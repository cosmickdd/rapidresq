import React, {useState} from 'react'
import api from '../services/api'
import { useNavigate } from 'react-router-dom'

export default function JobForm(){
  const [caller, setCaller] = useState('')
  const [pickupLng, setPickupLng] = useState('')
  const [pickupLat, setPickupLat] = useState('')
  const [dropLng, setDropLng] = useState('')
  const [dropLat, setDropLat] = useState('')
  const [specialty, setSpecialty] = useState('')
  const navigate = useNavigate()
  const [error, setError] = useState('')

  const submit = async (e)=>{
    e.preventDefault()
    setError('')
    try{
      const payload = {
        caller_name: caller,
        pickup: { lng: parseFloat(pickupLng), lat: parseFloat(pickupLat) },
        dropoff: dropLng && dropLat ? { lng: parseFloat(dropLng), lat: parseFloat(dropLat) } : null,
        specialty_needed: specialty || null
      }
      await api.post('/jobs/', payload)
      navigate('/jobs')
    }catch(err){ setError('Failed to create job') }
  }

  return (
    <div className="card">
      <h2>Create Job</h2>
      <form onSubmit={submit} className="form">
        <label>Caller name<input value={caller} onChange={e=>setCaller(e.target.value)} required /></label>
        <label>Pickup lng<input value={pickupLng} onChange={e=>setPickupLng(e.target.value)} required /></label>
        <label>Pickup lat<input value={pickupLat} onChange={e=>setPickupLat(e.target.value)} required /></label>
        <label>Dropoff lng<input value={dropLng} onChange={e=>setDropLng(e.target.value)} /></label>
        <label>Dropoff lat<input value={dropLat} onChange={e=>setDropLat(e.target.value)} /></label>
        <label>Specialty needed<input value={specialty} onChange={e=>setSpecialty(e.target.value)} /></label>
        <div className="form-actions">
          <button className="btn primary" type="submit">Create</button>
        </div>
        {error && <p className="error">{error}</p>}
      </form>
    </div>
  )
}
