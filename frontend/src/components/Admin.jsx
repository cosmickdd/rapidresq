import React, {useEffect, useState} from 'react'
import api, { setAuthToken } from '../services/api'

export default function Admin(){
  const [logs, setLogs] = useState([])
  const [status, setStatus] = useState(null)
  const [error, setError] = useState('')

  useEffect(()=>{
    const load = async ()=>{
      try{
        const r1 = await api.get('/admin/logs/')
        setLogs(r1.data.logs)
        const r2 = await api.get('/admin/status/')
        setStatus(r2.data)
      }catch(e){ setError('Unable to load admin data (ensure you are an admin and logged in)') }
    }
    // If an admin token was saved previously, apply it so requests authenticate.
    const t = localStorage.getItem('rr_admin_token')
    if(t) setAuthToken(t)
    load()
  },[])

  return (
    <div className="card">
      <h2>Admin Console</h2>
      {error && <p className="error">{error}</p>}
      {status && (
        <div className="card">
          <h4>System Status</h4>
          <p>Ambulances: {status.ambulances} — Jobs total: {status.jobs_total}</p>
          <pre style={{whiteSpace:'pre-wrap'}}>{JSON.stringify(status.jobs_by_status,null,2)}</pre>
        </div>
      )}
      <div className="card">
        <h4>Recent Admin Logs</h4>
        <table className="table">
          <thead><tr><th>When</th><th>User</th><th>Action</th><th>Object</th><th>Message</th></tr></thead>
          <tbody>
            {logs.map(l=> (
              <tr key={l.id}><td>{new Date(l.action_time).toLocaleString()}</td><td>{l.user}</td><td>{l.action_flag}</td><td>{l.object_repr}</td><td>{l.change_message}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
