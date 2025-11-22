from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import JobViewSet, AmbulanceViewSet, TelemetryViewSet, DriverActionsViewSet, DriverAuthViewSet, AdminAuthViewSet
from .admin_views import AdminLogsView, AdminStatusView
from .admin_views import AdminCreateDriverView

router = DefaultRouter()
router.register('jobs', JobViewSet, basename='job')
router.register('ambulances', AmbulanceViewSet, basename='ambulance')
router.register('telemetry', TelemetryViewSet, basename='telemetry')
router.register('driver-actions', DriverActionsViewSet, basename='driver-actions')
router.register('driver-auth', DriverAuthViewSet, basename='driver-auth')
router.register('admin-auth', AdminAuthViewSet, basename='admin-auth')

urlpatterns = [
    path('', include(router.urls)),
    path('admin/logs/', AdminLogsView.as_view()),
    path('admin/status/', AdminStatusView.as_view()),
    path('admin/create-driver/', AdminCreateDriverView.as_view()),
]
