"""Simple test harness to emulate drivers and callers.
Usage: python scripts/load_test.py --jobs 100 --drivers 20
"""
import argparse
import requests
import threading
import time
from random import uniform, choice

API = 'http://localhost:8000/api'

def create_ambulances(n):
    for i in range(n):
        payload = {'identifier': f'drv{i}', 'location': {'lng': -0.1+uniform(-0.01,0.01),'lat': 51.5+uniform(-0.01,0.01)}, 'is_available': True}
        try:
            requests.post(f'{API}/ambulances/', json=payload)
        except Exception as e:
            print('ambulance create err', e)

def create_job(i):
    payload = {
        'caller_name': f'caller{i}',
        'pickup': {'lng': -0.1+uniform(-0.02,0.02), 'lat': 51.5+uniform(-0.02,0.02)},
        'dropoff': {'lng': -0.12, 'lat': 51.52}
    }
    try:
        r = requests.post(f'{API}/jobs/', json=payload)
        print('job', r.status_code)
    except Exception as e:
        print('job err', e)

def main():
    p = argparse.ArgumentParser()
    p.add_argument('--jobs', type=int, default=100)
    p.add_argument('--drivers', type=int, default=20)
    args = p.parse_args()

    create_ambulances(args.drivers)

    threads = []
    for i in range(args.jobs):
        t = threading.Thread(target=create_job, args=(i,))
        t.start()
        threads.append(t)
        time.sleep(0.005)

    for t in threads:
        t.join()

if __name__ == '__main__':
    main()
