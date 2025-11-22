from django.contrib.gis.db import models
from django.utils import timezone
from django.conf import settings

class Ambulance(models.Model):
    identifier = models.CharField(max_length=64, unique=True)
    location = models.PointField(geography=True, null=True, blank=True)
    last_seen = models.DateTimeField(null=True, blank=True)
    is_available = models.BooleanField(default=True)
    specialties = models.JSONField(default=list)  # e.g. ['cardiac','trauma']

    def __str__(self):
        return self.identifier

class Driver(models.Model):
    # Link driver to Django User for proper authentication
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='driver')
    name = models.CharField(max_length=128)
    ambulance = models.OneToOneField(Ambulance, on_delete=models.CASCADE, related_name='driver')
    fcm_token = models.TextField(blank=True, null=True)

class Job(models.Model):
    STATUS_CHOICES = [
        ('pending','Pending'),
        ('assigned','Assigned'),
        ('accepted','Accepted'),
        ('cancelled','Cancelled'),
        ('completed','Completed'),
        ('failed','Failed'),
    ]
    caller_name = models.CharField(max_length=128)
    pickup = models.PointField(geography=True)
    dropoff = models.PointField(geography=True, null=True, blank=True)
    specialty_needed = models.CharField(max_length=64, null=True, blank=True)
    status = models.CharField(max_length=32, choices=STATUS_CHOICES, default='pending')
    created_at = models.DateTimeField(default=timezone.now)
    assigned_ambulance = models.ForeignKey(Ambulance, on_delete=models.SET_NULL, null=True, blank=True)
    caller_fcm_token = models.TextField(null=True, blank=True)

class TelemetryPing(models.Model):
    ambulance = models.ForeignKey(Ambulance, on_delete=models.CASCADE, related_name='pings')
    ts = models.DateTimeField(default=timezone.now)
    location = models.PointField(geography=True)
    speed = models.FloatField(null=True, blank=True)

    class Meta:
        indexes = [models.Index(fields=['ts']),]
