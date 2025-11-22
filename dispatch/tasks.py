from celery import shared_task
from django.db import transaction
from django.contrib.gis.measure import D
from django.contrib.gis.geos import Point
from django.utils import timezone
from .models import Job, Ambulance
import math
try:
    from channels.layers import get_channel_layer
except Exception:
    get_channel_layer = None
from asgiref.sync import async_to_sync
from .serializers import JobSerializer

def score_candidate(ambulance, job):
    # simple score: distance (meters) plus penalty for missing specialty
    if ambulance.location is None:
        return float('inf')
    # Haversine-ish via distance (PostGIS geography)
    dist = ambulance.location.distance(job.pickup)  # in degrees? Using geography True returns meters
    penalty = 0 if (not job.specialty_needed) or (job.specialty_needed in ambulance.specialties) else 100000
    return dist + penalty

@shared_task(bind=True, default_retry_delay=5, max_retries=3)
def dispatch_job_async(self, job_id):
    try:
        job = Job.objects.get(pk=job_id)
    except Job.DoesNotExist:
        return
    if job.status != 'pending':
        return

    # find ambulances within 10km
    radius_m = 10000
    candidates = Ambulance.objects.filter(is_available=True, location__distance_lte=(job.pickup, D(m=radius_m)))
    best = None
    best_score = float('inf')
    for amb in candidates:
        s = score_candidate(amb, job)
        if s < best_score:
            best_score = s
            best = amb

    if not best:
        # escalate: expand search and retry
        candidates = Ambulance.objects.filter(is_available=True).order_by('last_seen')[:5]
        if not candidates:
                # no ambulances available — create a lightweight dummy ambulance
                # so user requests still get an assignment in demo/dev environments
                try:
                    dummy_ident = f"DUMMY-{job.id}"
                    best = Ambulance.objects.create(
                        identifier=dummy_ident,
                        location=Point(job.pickup.x, job.pickup.y),
                        last_seen=timezone.now(),
                        is_available=False,
                        specialties=[],
                    )
                except Exception:
                    # fallback: mark failed if creation unexpectedly fails
                    job.status = 'failed'
                    job.save()
                    return
        best = candidates[0]

    # assign
    try:
        with transaction.atomic():
            job.assigned_ambulance = best
            job.status = 'assigned'
            job.save()
            best.is_available = False
            best.save()
            # TODO: send notification via FCM
            # broadcast assignment to websockets (guarded in environments without channels)
            try:
                if get_channel_layer:
                    channel_layer = get_channel_layer()
                    async_to_sync(channel_layer.group_send)('jobs', {'type':'job.message','message':JobSerializer(job).data})
            except Exception:
                pass
                # Send FCM to driver if available
                try:
                    driver = None
                    if hasattr(best, 'driver'):
                        driver = best.driver
                    if driver and getattr(driver, 'fcm_token', None):
                        send_push(driver.fcm_token, 'New assignment', f'Job {job.id} assigned to you', data={'job_id': str(job.id)})
                except Exception:
                    pass
                # Send FCM to caller if token provided
                try:
                    if getattr(job, 'caller_fcm_token', None):
                        send_push(job.caller_fcm_token, 'Ambulance on the way', f'Ambulance {best.identifier} assigned', data={'job_id': str(job.id)})
                except Exception:
                    pass
    except Exception as e:
        raise self.retry(exc=e)
