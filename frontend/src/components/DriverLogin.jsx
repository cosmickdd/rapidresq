import React, {useState} from 'react'
import api, { setAuthToken } from '../services/api'
import { useNavigate } from 'react-router-dom'

export default function DriverLogin(){
  const [name, setName] = useState('')
  const [ambulance, setAmbulance] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const submit = async (e)=>{
    e.preventDefault(); setError('')
    try{
      const r = await api.post('/driver-auth/login/', { name, ambulance_identifier: ambulance })
      const token = r.data.token
      setAuthToken(token)
      localStorage.setItem('rr_token', token)
      navigate('/')
    }catch(err){
      setError(err?.response?.data?.error || 'Login failed')
    }
  }

  return (
    <div className="card">
      <h2>Driver Login</h2>
      <form onSubmit={submit} className="form">
        <label>Name<input value={name} onChange={e=>setName(e.target.value)} required /></label>
        <label>Ambulance Identifier<input value={ambulance} onChange={e=>setAmbulance(e.target.value)} required /></label>
        <div className="form-actions"><button className="btn primary">Login</button></div>
        {error && <p className="error">{error}</p>}
      </form>
    </div>
  )
}
