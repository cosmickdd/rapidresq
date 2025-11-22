import pytest
from django.contrib.gis.geos import Point
from dispatch.models import Ambulance, Job
from django.test import Client
import threading

@pytest.mark.django_db(transaction=True)
def test_concurrent_job_creations(settings):
    # create some ambulances
    for i in range(10):
        Ambulance.objects.create(identifier=f'amb{i}', location=Point(0.0+i*0.01, 0.0+i*0.01), is_available=True)

    c = Client()
    def create_job(i):
        payload = {
            'caller_name': f'caller{i}',
            'pickup': {'lng': 0.0 + (i%5)*0.01, 'lat': 0.0 + (i%5)*0.01},
            'dropoff': {'lng': 0.1, 'lat': 0.1}
        }
        c.post('/api/jobs/', data=payload, content_type='application/json')

    threads = []
    n = 1000
    for i in range(n):
        t = threading.Thread(target=create_job, args=(i,))
        t.start()
        threads.append(t)

    for t in threads:
        t.join()

    assert Job.objects.count() == n
