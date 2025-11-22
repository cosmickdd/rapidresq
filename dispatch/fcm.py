import firebase_admin
from firebase_admin import messaging, credentials
from django.conf import settings

_app = None
def _init():
    global _app
    if _app:
        return
    if settings.FIREBASE_CREDENTIALS:
        cred = credentials.Certificate(settings.FIREBASE_CREDENTIALS)
        _app = firebase_admin.initialize_app(cred)

def send_push(token, title, body, data=None):
    _init()
    if not token:
        return None
    message = messaging.Message(
        token=token,
        notification=messaging.Notification(title=title, body=body),
        data=data or {}
    )
    return messaging.send(message)
