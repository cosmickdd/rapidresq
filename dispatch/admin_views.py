from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAdminUser
from django.contrib.admin.models import LogEntry
from django.contrib.auth import get_user_model
from django.utils import timezone
from .models import Ambulance, Job
from django.contrib.auth import get_user_model
from django.utils.crypto import get_random_string
from rest_framework import status
from rest_framework.authtoken.models import Token


class AdminCreateDriverView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request):
        # expects: { name, ambulance_identifier, username(optional), email(optional) }
        data = request.data
        name = data.get('name')
        amb_ident = data.get('ambulance_identifier')
        username = data.get('username')
        email = data.get('email')
        if not name or not amb_ident:
            return Response({'error':'name and ambulance_identifier required'}, status=status.HTTP_400_BAD_REQUEST)
        # ensure ambulance exists or create
        amb, created = Ambulance.objects.get_or_create(identifier=amb_ident)
        # ensure ambulance not already assigned to a driver
        if hasattr(amb, 'driver'):
            return Response({'error':'ambulance already has a driver'}, status=status.HTTP_400_BAD_REQUEST)

        # create user account
        User = get_user_model()
        if not username:
            username = f"drv_{get_random_string(6).lower()}"
        password = get_random_string(10)
        user = User.objects.create(username=username, email=email or '')
        user.set_password(password)
        user.is_active = True
        user.save()

        # create driver and link
        from .models import Driver
        driver = Driver.objects.create(user=user, name=name, ambulance=amb)

        # create auth token for user
        token, _ = Token.objects.get_or_create(user=user)

        return Response({
            'username': user.username,
            'password': password,
            'email': user.email,
            'ambulance_identifier': amb.identifier,
            'token': token.key,
        }, status=status.HTTP_201_CREATED)

class AdminLogsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        qs = LogEntry.objects.select_related('user').order_by('-action_time')[:200]
        data = []
        for e in qs:
            data.append({
                'id': e.id,
                'action_time': e.action_time,
                'user': getattr(e.user, 'username', str(e.user)),
                'content_type': str(e.content_type),
                'object_repr': e.object_repr,
                'action_flag': e.get_action_flag_display(),
                'change_message': e.change_message,
            })
        return Response({'logs': data})


class AdminStatusView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        ambulances = Ambulance.objects.count()
        jobs_total = Job.objects.count()
        jobs_by_status = {s: Job.objects.filter(status=s).count() for s, _ in Job._meta.get_field('status').choices}
        uptime = timezone.now()
        return Response({
            'ambulances': ambulances,
            'jobs_total': jobs_total,
            'jobs_by_status': jobs_by_status,
            'server_time': uptime,
        })
