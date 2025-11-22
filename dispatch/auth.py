from rest_framework.authentication import BaseAuthentication
from rest_framework import exceptions
from .models import Driver

class DriverTokenAuthentication(BaseAuthentication):
    keyword = 'Token'

    def authenticate(self, request):
        auth = request.headers.get('Authorization')
        if not auth:
            return None
        parts = auth.split()
        if len(parts) != 2 or parts[0] != self.keyword:
            return None
        token = parts[1]
        try:
            driver = Driver.objects.get(token=token)
        except Driver.DoesNotExist:
            raise exceptions.AuthenticationFailed('Invalid token')
        # return driver as the 'user' for request.user
        return (driver, token)
