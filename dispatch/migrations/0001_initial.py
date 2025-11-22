from django.db import migrations, models
from django.conf import settings
import django.utils.timezone
import django.contrib.gis.db.models as geomodels


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='Ambulance',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('identifier', models.CharField(max_length=64, unique=True)),
                ('location', geomodels.PointField(geography=True, null=True, blank=True)),
                ('last_seen', models.DateTimeField(null=True, blank=True)),
                ('is_available', models.BooleanField(default=True)),
                ('specialties', models.JSONField(default=list)),
            ],
        ),
        migrations.CreateModel(
            name='Driver',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=128)),
                ('fcm_token', models.TextField(blank=True, null=True)),
                ('ambulance', models.OneToOneField(on_delete=models.deletion.CASCADE, related_name='driver', to='dispatch.ambulance')),
                ('user', models.OneToOneField(blank=True, null=True, on_delete=models.deletion.SET_NULL, related_name='driver', to=settings.AUTH_USER_MODEL)),
            ],
        ),
        migrations.CreateModel(
            name='Job',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('caller_name', models.CharField(max_length=128)),
                ('pickup', geomodels.PointField(geography=True)),
                ('dropoff', geomodels.PointField(geography=True, null=True, blank=True)),
                ('specialty_needed', models.CharField(max_length=64, null=True, blank=True)),
                ('status', models.CharField(choices=[('pending', 'Pending'), ('assigned', 'Assigned'), ('accepted', 'Accepted'), ('cancelled', 'Cancelled'), ('completed', 'Completed'), ('failed', 'Failed')], default='pending', max_length=32)),
                ('created_at', models.DateTimeField(default=django.utils.timezone.now)),
                ('caller_fcm_token', models.TextField(null=True, blank=True)),
                ('assigned_ambulance', models.ForeignKey(blank=True, null=True, on_delete=models.deletion.SET_NULL, to='dispatch.ambulance')),
            ],
        ),
        migrations.CreateModel(
            name='TelemetryPing',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('ts', models.DateTimeField(default=django.utils.timezone.now)),
                ('location', geomodels.PointField(geography=True)),
                ('speed', models.FloatField(blank=True, null=True)),
                ('ambulance', models.ForeignKey(on_delete=models.deletion.CASCADE, related_name='pings', to='dispatch.ambulance')),
            ],
        ),
        migrations.AddIndex(
            model_name='telemetryping',
            index=models.Index(fields=['ts'], name='dispatch_tele_ts_idx'),
        ),
    ]
