from rest_framework import serializers
from .models import Ambulance, Driver, Job, TelemetryPing
from django.contrib.gis.geos import Point
import json

class PointField(serializers.Field):
    def to_representation(self, value):
        return {'lng': value.x, 'lat': value.y}
    def to_internal_value(self, data):
        # Accept either a dict/object or a JSON-encoded string (PowerShell may send JSON as string)
        if isinstance(data, str):
            try:
                data = json.loads(data)
            except Exception:
                raise serializers.ValidationError('Invalid JSON for PointField')
        if not isinstance(data, dict):
            raise serializers.ValidationError('Point data must be an object with "lng" and "lat"')
        try:
            return Point(data['lng'], data['lat'])
        except KeyError:
            raise serializers.ValidationError('Point object requires "lng" and "lat"')

class AmbulanceSerializer(serializers.ModelSerializer):
    location = PointField()
    class Meta:
        model = Ambulance
        fields = '__all__'

class DriverSerializer(serializers.ModelSerializer):
    ambulance = AmbulanceSerializer()
    class Meta:
        model = Driver
        fields = '__all__'

class JobSerializer(serializers.ModelSerializer):
    pickup = PointField()
    dropoff = PointField(allow_null=True, required=False)
    class Meta:
        model = Job
        fields = '__all__'

class TelemetryPingSerializer(serializers.ModelSerializer):
    location = PointField()
    class Meta:
        model = TelemetryPing
        fields = '__all__'
