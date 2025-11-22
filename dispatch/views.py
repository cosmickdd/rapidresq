from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db import transaction
from django.contrib.gis.db.models.functions import Distance
from django.contrib.gis.geos import Point
from .models import Ambulance, Driver, Job, TelemetryPing
from .serializers import AmbulanceSerializer, DriverSerializer, JobSerializer, TelemetryPingSerializer
from .tasks import dispatch_job_async
from rest_framework.authentication import TokenAuthentication
from rest_framework.authtoken.models import Token
from django.contrib.auth import get_user_model
from django.contrib.auth import authenticate
try:
    from channels.layers import get_channel_layer
except Exception:
    get_channel_layer = None
from asgiref.sync import async_to_sync

class JobViewSet(viewsets.ModelViewSet):
    queryset = Job.objects.all().order_by('-created_at')
    serializer_class = JobSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        job = serializer.save()
        # enqueue dispatch task
        dispatch_job_async.delay(job.id)
        # notify websocket listeners about new job
        try:
            if get_channel_layer:
                channel_layer = get_channel_layer()
                async_to_sync(channel_layer.group_send)('jobs', {'type':'job.message','message':JobSerializer(job).data})
        except Exception:
            pass
        return Response(JobSerializer(job).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        job = self.get_object()
        job.status = 'cancelled'
        job.save()
        try:
            if get_channel_layer:
                channel_layer = get_channel_layer()
                async_to_sync(channel_layer.group_send)('jobs', {'type':'job.message','message':JobSerializer(job).data})
        except Exception:
            pass
        return Response({'status':'cancelled'})

class AmbulanceViewSet(viewsets.ModelViewSet):
    queryset = Ambulance.objects.all()
    serializer_class = AmbulanceSerializer

class TelemetryViewSet(viewsets.GenericViewSet):
    queryset = TelemetryPing.objects.all()
    serializer_class = TelemetryPingSerializer

    @action(detail=False, methods=['post'])
    def ping(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ping = serializer.save()
        # update ambulance last location and last_seen
        amb = ping.ambulance
        amb.location = ping.location
        amb.last_seen = ping.ts
        amb.save()
        # broadcast telemetry ping to websocket listeners
        try:
            if get_channel_layer:
                channel_layer = get_channel_layer()
                async_to_sync(channel_layer.group_send)('telemetry', {'type':'telemetry.message','message':TelemetryPingSerializer(ping).data})
        except Exception:
            pass
        return Response(serializer.data)

    
class DriverActionsViewSet(viewsets.ViewSet):
    authentication_classes = [TokenAuthentication]

    @action(detail=False, methods=['post'])
    def accept(self, request):
        # expects JSON: {"job_id": 1}
        job_id = request.data.get('job_id')
        if not job_id:
            return Response({'error':'job_id required'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            job = Job.objects.get(pk=job_id)
        except Job.DoesNotExist:
            return Response({'error':'job not found'}, status=status.HTTP_404_NOT_FOUND)
        # the authenticated user is request.user (Django User)
        user = getattr(request, 'user', None)
        if not user:
            return Response({'error':'authentication required'}, status=status.HTTP_403_FORBIDDEN)
        try:
            driver = user.driver
        except Exception:
            return Response({'error':'invalid driver'}, status=status.HTTP_403_FORBIDDEN)
        amb = driver.ambulance
        # ensure ambulance is the assigned one
        if job.assigned_ambulance_id != amb.id:
            return Response({'error':'ambulance not assigned to this job'}, status=status.HTTP_400_BAD_REQUEST)
        job.status = 'accepted'
        job.save()
        try:
            if get_channel_layer:
                channel_layer = get_channel_layer()
                async_to_sync(channel_layer.group_send)('jobs', {'type':'job.message','message':JobSerializer(job).data})
        except Exception:
            pass
        return Response({'status':'accepted'})


class DriverAuthViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['post'])
    def login(self, request):
        # login using driver name and ambulance identifier; returns DRF Token
        name = request.data.get('name')
        ambulance_id = request.data.get('ambulance_identifier')
        if not name or not ambulance_id:
            return Response({'error':'name and ambulance_identifier required'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            amb = Ambulance.objects.get(identifier=ambulance_id)
            driver = amb.driver
        except Exception:
            return Response({'error':'driver not found for ambulance'}, status=status.HTTP_404_NOT_FOUND)
        if driver.name != name:
            return Response({'error':'invalid credentials'}, status=status.HTTP_403_FORBIDDEN)
        # ensure driver has a linked User
        User = get_user_model()
        if not driver.user:
            # create a lightweight user account and link it
            username = f"driver_{driver.id}"
            user = User.objects.create(username=username)
            user.set_unusable_password()
            user.save()
            driver.user = user
            driver.save()
        else:
            user = driver.user
        token, created = Token.objects.get_or_create(user=user)
        return Response({'token': token.key, 'ambulance_id': amb.identifier})


class AdminAuthViewSet(viewsets.ViewSet):
    """Simple admin login to obtain a DRF Token for admin console usage."""
    @action(detail=False, methods=['post'])
    def login(self, request):
        username = request.data.get('username')
        password = request.data.get('password')
        if not username or not password:
            return Response({'error':'username and password required'}, status=status.HTTP_400_BAD_REQUEST)
        user = authenticate(request, username=username, password=password)
        if user is None:
            return Response({'error':'invalid credentials'}, status=status.HTTP_403_FORBIDDEN)
        if not user.is_staff:
            return Response({'error':'not an admin user'}, status=status.HTTP_403_FORBIDDEN)
        token, _ = Token.objects.get_or_create(user=user)
        return Response({'token': token.key, 'username': user.username})
