import React, { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet'
import L from 'leaflet'
import useWebSocket from '../utils/useWebSocket'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

export default function TelemetryMap({ pickup, job }){
  const [ambulances, setAmbulances] = useState([])
  const { send } = useWebSocket('/ws/telemetry/', {
    onOpen: ()=> console.debug('ws open: telemetry'),
    onMessage: (msg)=>{
      // expected shape: { type: 'telemetry', data: { ambulances: [...] } } OR data single object
      try{
        if(msg && msg.type === 'telemetry' && msg.data){
          const d = msg.data
          if(Array.isArray(d)) setAmbulances(d)
          else if(d.ambulances) setAmbulances(d.ambulances)
          else if(d.id) setAmbulances(prev=>{
            const idx = prev.findIndex(x=> x.id === d.id)
            if(idx===-1) return [...prev, d]
            const copy = [...prev]; copy[idx] = { ...copy[idx], ...d }; return copy
          })
        }
      }catch(e){ console.warn('telemetry parse', e) }
    },
    onClose: ()=> console.debug('ws closed: telemetry')
  })

  useEffect(()=>{
    // fallback polling for first load / if websocket isn't available
    let mounted = true
    const fetchAmb = async ()=>{
      try{
        const r = await fetch('/api/ambulances/')
        const data = await r.json()
        if(mounted) setAmbulances(data)
      }catch(e){ console.warn('fetch ambulances', e) }
    }
    fetchAmb()
    const t = setInterval(fetchAmb, 5000)
    return ()=>{ mounted = false; clearInterval(t) }
  },[])

  const center = pickup ? [pickup.lat, pickup.lng] : (ambulances[0] ? [ambulances[0].location.lat, ambulances[0].location.lng] : [12.9716,77.5946])

  return (
    <MapContainer center={center} zoom={13} style={{ height: '360px', width: '100%', borderRadius:12 }}>
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {pickup && (
        <Marker position={[pickup.lat, pickup.lng]}>
          <Popup>Pickup location</Popup>
        </Marker>
      )}
      {ambulances.map(a=> a.location && (
        <Marker key={a.id} position={[a.location.lat, a.location.lng]}>
          <Popup>{a.identifier} — {a.is_available ? 'Available' : 'Busy'}</Popup>
        </Marker>
      ))}
      {job && job.assigned_ambulance && (
        <Circle center={center} radius={50} pathOptions={{ color: 'lime' }} />
      )}
    </MapContainer>
  )
}
