import React, { useEffect, useState, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'
import api from '../services/api'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

function FitBounds({ points }){
  const map = useMap()
  useEffect(()=>{
    if(!points || points.length===0) return
    const latlngs = points.map(p=> [p.lat, p.lng])
    map.fitBounds(latlngs, { padding: [60,60] })
  }, [map, points])
  return null
}

function haversine(a,b){
  const toRad = v=> v * Math.PI / 180
  const R = 6371
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat); const lat2 = toRad(b.lat)
  const sinLat = Math.sin(dLat/2); const sinLon = Math.sin(dLon/2)
  const c = 2 * Math.atan2(Math.sqrt(sinLat*sinLat + Math.cos(lat1)*Math.cos(lat2)*sinLon*sinLon), Math.sqrt(1 - (sinLat*sinLat + Math.cos(lat1)*Math.cos(lat2)*sinLon*sinLon)))
  return R * c
}

export default function RideView({ jobId, pickup }){
  const [job, setJob] = useState(null)
  const [ambulance, setAmbulance] = useState(null)
  const [loading, setLoading] = useState(true)
  const pollRef = useRef(null)

  useEffect(()=>{
    let mounted = true
    const poll = async ()=>{
      try{
        const res = await api.get(`/jobs/${jobId}/`)
        if(!mounted) return
        setJob(res.data)
        if(res.data.assigned_ambulance){
          // fetch ambulance details
          try{
            const a = await api.get(`/ambulances/${res.data.assigned_ambulance}/`)
            if(mounted) setAmbulance(a.data)
          }catch(e){
            // fallback to list
            try{ const list = await api.get('/ambulances/'); const found = list.data.find(x=> x.id === res.data.assigned_ambulance); if(found && mounted) setAmbulance(found) }catch(e){}
          }
        }
        // stop polling once accepted
        if(res.data.status === 'assigned' || res.data.status === 'accepted'){
          setLoading(false)
          return
        }
      }catch(e){ }
      pollRef.current = setTimeout(poll, 2500)
    }
    poll()
    return ()=>{ mounted = false; if(pollRef.current) clearTimeout(pollRef.current) }
  }, [jobId])

  const points = []
  if(pickup) points.push(pickup)
  if(ambulance && ambulance.location) points.push({ lat: ambulance.location.lat, lng: ambulance.location.lng })

  const distanceKm = (ambulance && ambulance.location) ? haversine({lat: pickup.lat, lng: pickup.lng}, {lat: ambulance.location.lat, lng: ambulance.location.lng}) : null
  const etaMins = distanceKm ? Math.max(1, Math.round((distanceKm / 40) * 60)) : null

  return (
    <div className="ride-view">
      <div className="ride-map">
        <MapContainer style={{ height: '100%', width: '100%' }} center={pickup? [pickup.lat, pickup.lng] : [12.97,77.59]} zoom={13}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap contributors' />
          {pickup && <Marker position={[pickup.lat, pickup.lng]}><Popup>Your pickup</Popup></Marker>}
          {ambulance && ambulance.location && <Marker position={[ambulance.location.lat, ambulance.location.lng]}><Popup>Ambulance {ambulance.identifier || ambulance.id}</Popup></Marker>}
          {points.length===2 && <Polyline positions={points.map(p=> [p.lat, p.lng])} pathOptions={{ color: '#00ffd6' }} />}
          <FitBounds points={points} />
        </MapContainer>
      </div>

      <div className="ride-status card">
        {loading && <div><strong>Locating ambulance…</strong><div className="muted">We are searching for available ambulances nearby. Please wait.</div></div>}
        {!loading && job && (
          <div>
            <h4>Ambulance assigned</h4>
            <div><strong>ID:</strong> {job.assigned_ambulance}</div>
            {ambulance && <div><strong>Vehicle:</strong> {ambulance.identifier}</div>}
            {ambulance && ambulance.driver && <div><strong>Driver:</strong> {ambulance.driver.name || ambulance.driver}</div>}
            {ambulance && ambulance.phone && <div><strong>Call:</strong> <a href={`tel:${ambulance.phone}`}>{ambulance.phone}</a></div>}
            {distanceKm !== null && <div><strong>Distance:</strong> {distanceKm.toFixed(2)} km • <strong>ETA:</strong> {etaMins} min</div>}
            <div style={{marginTop:8}}><button className="btn" onClick={()=>{ navigator.geolocation.getCurrentPosition(()=>{}) }}>Refresh</button></div>
          </div>
        )}
      </div>
    </div>
  )
}
