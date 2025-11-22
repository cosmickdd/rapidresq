import React, {useState} from 'react'
import api, { setAuthToken } from '../services/api'
import { useNavigate } from 'react-router-dom'

export default function AdminLogin(){
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const submit = async (e)=>{
    e.preventDefault(); setError('')
    try{
      const r = await api.post('/admin-auth/login/', { username, password })
      const token = r.data.token
      setAuthToken(token)
      localStorage.setItem('rr_admin_token', token)
      navigate('/admin')
    }catch(err){
      setError(err?.response?.data?.error || 'Login failed')
    }
  }

  return (
    <div className="card">
      <h2>Admin Login</h2>
      <form onSubmit={submit} className="form">
        <label>Username<input value={username} onChange={e=>setUsername(e.target.value)} required /></label>
        <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required /></label>
        <div className="form-actions"><button className="btn primary">Login</button></div>
        {error && <p className="error">{error}</p>}
      </form>
    </div>
  )
}
