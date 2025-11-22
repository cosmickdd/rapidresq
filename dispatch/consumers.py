import json
from channels.generic.websocket import AsyncJsonWebsocketConsumer

class TelemetryConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        await self.channel_layer.group_add('telemetry', self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard('telemetry', self.channel_name)

    async def telemetry_message(self, event):
        # event['message'] expected to be a dict
        await self.send_json({'type': 'telemetry', 'data': event.get('message')})

    async def receive_json(self, content):
        # clients may send subscribe or other commands; echo for now
        await self.send_json({'received': content})

class JobsConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        await self.channel_layer.group_add('jobs', self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard('jobs', self.channel_name)

    async def job_message(self, event):
        await self.send_json({'type': 'job', 'data': event.get('message')})

    async def receive_json(self, content):
        await self.send_json({'received': content})
