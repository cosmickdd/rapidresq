"""Automated demo client: simulates a caller and one driver.

Usage: python scripts/demo_client.py --server http://localhost:8000
"""
import asyncio
import json
import sys
import argparse
import httpx
import websockets


async def driver_flow(server, ambulance_identifier, driver_name):
    # login to get token
    async with httpx.AsyncClient() as client:
        r = await client.post(f"{server}/api/driver-auth/login/", json={'name': driver_name, 'ambulance_identifier': ambulance_identifier})
        if r.status_code != 200:
            print('Driver login failed', r.text)
            return
        token = r.json()['token']
        print('Driver token:', token)

        # connect to websockets
        jobs_ws = websockets.connect(server.replace('http', 'ws') + '/ws/jobs/')
        telemetry_ws = websockets.connect(server.replace('http', 'ws') + '/ws/telemetry/')
        async with jobs_ws as jw, telemetry_ws as tw:
            print('Driver connected to websockets')
            # listen for messages and accept assigned job
            async for msg in jw:
                print('Driver got job message:', msg)
                try:
                    data = json.loads(msg)
                except Exception:
                    continue
                # if assigned to this ambulance, accept it
                job = data.get('data') or data.get('message') or data
                try:
                    jid = job.get('id')
                    assigned = job.get('assigned_ambulance')
                    if assigned:
                        amb_ident = assigned.get('identifier') or assigned.get('identifier')
                        if amb_ident == ambulance_identifier and job.get('status') == 'assigned':
                            print('Accepting job', jid)
                            await client.post(f"{server}/api/driver-actions/accept/", json={'job_id': jid}, headers={'Authorization': f'Token {token}'})
                except Exception:
                    pass


async def caller_flow(server):
    async with httpx.AsyncClient() as client:
        # create a job
        payload = {'caller_name': 'DemoCaller', 'pickup': {'lng': -0.1, 'lat': 51.5}, 'dropoff': {'lng': -0.11, 'lat': 51.51}}
        r = await client.post(f"{server}/api/jobs/", json=payload)
        print('Caller created job', r.status_code, r.text)
        # connect to jobs websocket and print updates for a short time
        uri = server.replace('http', 'ws') + '/ws/jobs/'
        async with websockets.connect(uri) as ws:
            print('Caller connected to jobs ws')
            for _ in range(10):
                try:
                    msg = await asyncio.wait_for(ws.recv(), timeout=5)
                    print('Caller received:', msg)
                except asyncio.TimeoutError:
                    break


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--server', default='http://localhost:8000')
    parser.add_argument('--ambulance', default='amb1')
    parser.add_argument('--driver', default='Driver One')
    args = parser.parse_args()
    # run caller and driver concurrently
    await asyncio.gather(
        caller_flow(args.server),
        driver_flow(args.server, args.ambulance, args.driver)
    )


if __name__ == '__main__':
    asyncio.run(main())
