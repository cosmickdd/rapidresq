import React, {useEffect, useState} from 'react'
import api from '../services/api'

export default function Jobs(){
  const [jobs, setJobs] = useState([])
  useEffect(()=>{
    api.get('/jobs/').then(r=>setJobs(r.data)).catch(()=>{})
  },[])
  return (
    <div className="card">
      <h2>Jobs</h2>
      <table className="table">
        <thead><tr><th>ID</th><th>Caller</th><th>Pickup</th><th>Status</th><th>Assigned</th></tr></thead>
        <tbody>
          {jobs.map(j=> (
            <tr key={j.id}>
              <td>{j.id}</td>
              <td>{j.caller_name}</td>
              <td>{j.pickup ? `${j.pickup.lat.toFixed(5)}, ${j.pickup.lng.toFixed(5)}` : '—'}</td>
              <td>{j.status}</td>
              <td>{j.assigned_ambulance || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
