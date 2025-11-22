import React, { useState, useEffect } from 'react'
import api from '../services/api'
import TelemetryMap from './TelemetryMap'
import RequestPanel from './RequestPanel'
import RideView from './RideView'

export default function Home(){
  const [status, setStatus] = useState('idle')
  const [pickup, setPickup] = useState(null)
  const [hospitals, setHospitals] = useState([])
  const [selectedHospital, setSelectedHospital] = useState(null)
  const [job, setJob] = useState(null)
  const [error, setError] = useState('')
  const [coverUrl, setCoverUrl] = useState(null)
  const [mode, setMode] = useState('idle') // 'idle' | 'choose' | 'ride'
  const [requestLoading, setRequestLoading] = useState(false)

  const onEmergency = async ()=>{
    setStatus('locating')
    setError('')
    if(!navigator.geolocation){
      setError('Geolocation not supported')
      setStatus('idle')
      return
    }
    navigator.geolocation.getCurrentPosition(async (pos)=>{
      const { latitude, longitude } = pos.coords
      setPickup({ lat: latitude, lng: longitude })
      setStatus('scanning')
      // query Overpass API for nearby hospitals (5km)
      try{
        const q = `[out:json];node(around:5000,${latitude},${longitude})["amenity"="hospital"];out body;`;
        const resp = await fetch('https://overpass-api.de/api/interpreter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `data=${encodeURIComponent(q)}`
        })
        const data = await resp.json()
        const list = (data.elements || []).map(n=>({ id: n.id, name: n.tags && (n.tags.name || 'Hospital'), lat: n.lat, lng: n.lon }))
        setHospitals(list)
        setStatus('choose')
        setMode('choose')
      }catch(e){
        setError('Failed to find nearby hospitals')
        setStatus('idle')
      }
    }, (err)=>{ setError('Location permission denied'); setStatus('idle') })
  }

  const createJob = async ()=>{
    if(!pickup) return setError('No pickup location')
    setStatus('creating')
    try{
      const payload = {
        caller_name: 'Caller (mobile)',
        pickup: { lng: pickup.lng, lat: pickup.lat },
        dropoff: selectedHospital ? { lng: selectedHospital.lng, lat: selectedHospital.lat } : null,
        specialty_needed: null
      }
      const r = await api.post('/jobs/', payload)
      setJob(r.data)
      setStatus('waiting')
      // poll up to 30s for assignment
      const start = Date.now()
      const poll = async ()=>{
        const res = await api.get(`/jobs/${r.data.id}/`)
        if(res.data.status === 'assigned' || res.data.status === 'accepted'){
          setJob(res.data)
          setStatus('assigned')
          return
        }
        if(Date.now() - start > 30000){
          setStatus('timeout')
          return
        }
        setTimeout(poll, 2500)
      }
      setTimeout(poll, 2000)
    }catch(e){ setError('Failed to create job'); setStatus('idle') }
  }

  // try to detect public asset at /assets/cover-image.svg and use if available
  React.useEffect(()=>{
    let mounted = true
    const tryFetch = async ()=>{
      try{
        const res = await fetch('/assets/cover-image.svg', { method: 'GET' })
        if(!mounted) return
        if(res.ok) setCoverUrl('/assets/cover-image.svg')
      }catch(e){ /* ignore */ }
    }
    tryFetch()
    return ()=>{ mounted = false }
  },[])

  // lock page-level scrolling while Home is mounted so the hero fills viewport
  useEffect(()=>{
    document.body.classList.add('home-locked')
    return ()=>{ document.body.classList.remove('home-locked') }
  }, [])

  const onSelectHospital = (h)=> setSelectedHospital(h)

  const onRequest = async ()=>{
    if(!selectedHospital || !pickup) return setError('No pickup/hospital selected')
    setRequestLoading(true)
    try{
      const payload = { caller_name: 'Caller (mobile)', pickup: { lng: pickup.lng, lat: pickup.lat }, dropoff: { lng: selectedHospital.lng, lat: selectedHospital.lat } }
      const r = await api.post('/jobs/', payload)
      // switch to ride view
      setJob(r.data)
      setMode('ride')
    }catch(e){ setError('Failed to create job') }
    setRequestLoading(false)
  }

  return (
    <div>
      <section className="hero card" style={ coverUrl ? { backgroundImage: `url(${coverUrl})`, backgroundSize: 'cover', backgroundPosition: 'center center' } : undefined }>
        <h1>Need emergency help?</h1>
        <p className="lead">If you are in an emergency, we will find the nearest available ambulance and the closest hospital — fast.</p>
        <div className="hero-actions">
          {mode === 'idle' && <button className="btn primary" onClick={onEmergency}>I'm in an emergency</button>}
          {mode !== 'ride' && <button className="btn" onClick={()=>{navigator.clipboard?.writeText(window.location.href)}}>Share Location</button>}
        </div>
        {status === 'locating' && <p className="muted">Acquiring device location…</p>}
        {status === 'scanning' && <p className="muted">Scanning nearby hospitals…</p>}
        {error && <p className="error">{error}</p>}
        {/* Hero inner dynamic area that fits within hero and scrolls internally */}
        <div className="hero-inner">
          {mode === 'choose' && (
            <div className="card panel">
              <RequestPanel hospitals={hospitals} selectedHospital={selectedHospital} onSelect={onSelectHospital} onRequest={onRequest} loading={requestLoading} />
            </div>
          )}

          {mode === 'ride' && job && (
            <div className="card panel ride-container">
              <RideView jobId={job.id} pickup={pickup} />
            </div>
          )}

          {pickup && mode === 'idle' && (
            <div className="card panel small">
              <h4>Nearby hospitals</h4>
              <div className="muted">Tap the emergency button to show options.</div>
            </div>
          )}
        </div>
      </section>

      {pickup && (
        <div className="card">
          <h3>Map</h3>
          <TelemetryMap pickup={pickup} job={job} />
        </div>
      )}

      {status === 'waiting' && (
        <div className="card">
          <h3>Searching for nearby ambulances</h3>
          <p className="muted">We are finding an ambulance — this may take up to 30 seconds.</p>
        </div>
      )}

      {status === 'assigned' && job && (
        <div className="card">
          <h3>Ambulance Assigned</h3>
          <p>Assigned ambulance: <strong>{job.assigned_ambulance}</strong></p>
          <p className="muted">Driver notified. Please prepare for pickup.</p>
        </div>
      )}

      {status === 'timeout' && (
        <div className="card">
          <h3>No ambulance found</h3>
          <p className="muted">We couldn't find a free ambulance within 30 seconds. Try expanding the search or call emergency services.</p>
        </div>
      )}
    </div>
  )
}
