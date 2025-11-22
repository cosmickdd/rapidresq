import React, {useEffect, useState} from 'react'
import api from '../services/api'

function haversine(lat1, lon1, lat2, lon2){
  const toRad = x => x * Math.PI/180
  const R = 6371e3
  const φ1 = toRad(lat1), φ2 = toRad(lat2)
  const Δφ = toRad(lat2-lat1)
  const Δλ = toRad(lon2-lon1)
  const a = Math.sin(Δφ/2)*Math.sin(Δφ/2) + Math.cos(φ1)*Math.cos(φ2)*Math.sin(Δλ/2)*Math.sin(Δλ/2)
  const c = 2*Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
  return R*c
}

export default function Hospital(){
  const [loc, setLoc] = useState(null)
  const [jobsNearby, setJobsNearby] = useState([])
  const [radius, setRadius] = useState(5000)
  const [error, setError] = useState('')

  useEffect(()=>{
    if(navigator.geolocation){
      navigator.geolocation.getCurrentPosition(pos=> setLoc({lat:pos.coords.latitude, lng:pos.coords.longitude}), ()=> setError('Location denied'))
    }
  },[])

  const scan = async ()=>{
    try{
      const r = await api.get('/jobs/')
      const list = r.data.filter(j=> j.dropoff && j.status!=='completed')
        .map(j=> ({...j, dist: haversine(loc.lat, loc.lng, j.dropoff.lat, j.dropoff.lng)}))
        .filter(j=> j.dist <= radius)
        .sort((a,b)=>a.dist-b.dist)
      setJobsNearby(list)
    }catch(e){ setError('Failed to fetch jobs') }
  }

  if(!loc) return <div className="card">Locating hospital... {error && <span className="error">{error}</span>}</div>

  return (
    <div className="card">
      <h2>Hospital Intake Panel</h2>
      <p className="muted">Location: {loc.lat.toFixed(5)}, {loc.lng.toFixed(5)}</p>
      <label>Scan radius (meters): <input value={radius} onChange={e=>setRadius(parseInt(e.target.value||0))} /></label>
      <div className="form-actions"><button className="btn primary" onClick={scan}>Scan for incoming jobs</button></div>
      <h4>Incoming Jobs ({jobsNearby.length})</h4>
      <table className="table"><thead><tr><th>ID</th><th>Caller</th><th>Dropoff</th><th>Distance (m)</th></tr></thead>
      <tbody>{jobsNearby.map(j=> (<tr key={j.id}><td>{j.id}</td><td>{j.caller_name}</td><td>{j.dropoff && `${j.dropoff.lat.toFixed(5)}, ${j.dropoff.lng.toFixed(5)}`}</td><td>{Math.round(j.dist)}</td></tr>))}</tbody>
      </table>
    </div>
  )
}
