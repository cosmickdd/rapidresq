from django.contrib import admin
from .models import Ambulance, Driver, Job, TelemetryPing

@admin.register(Ambulance)
class AmbulanceAdmin(admin.ModelAdmin):
    list_display = ('identifier','is_available','last_seen')

@admin.register(Driver)
class DriverAdmin(admin.ModelAdmin):
    list_display = ('name','ambulance')

@admin.register(Job)
class JobAdmin(admin.ModelAdmin):
    list_display = ('caller_name','status','assigned_ambulance','created_at')

@admin.register(TelemetryPing)
class TelemetryAdmin(admin.ModelAdmin):
    list_display = ('ambulance','ts')
