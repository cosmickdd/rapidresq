import React, {useEffect, useState} from 'react'
import api, { setAuthToken } from '../services/api'
import useWebSocket from '../utils/useWebSocket'

function getStored(){
  const token = localStorage.getItem('rr_token')
  const amb = localStorage.getItem('rr_ambulance_id')
  return { token, ambulance_id: amb ? parseInt(amb) : null }
}

export default function DriverPanel(){
  const [state, setState] = useState(getStored())
  const [jobs, setJobs] = useState([])
  const [error, setError] = useState('')

  const { send } = useWebSocket('/ws/jobs/', {
    onOpen: ()=> console.debug('ws open: jobs'),
    onMessage: (msg)=>{
      try{
        if(msg && msg.type === 'job' && msg.data){
          const j = msg.data
          // if job is for this ambulance, update list
          if(j.assigned_ambulance === state.ambulance_id){
            setJobs(prev=>{
              const idx = prev.findIndex(x=> x.id === j.id)
              if(idx===-1) return [j, ...prev]
              const copy = [...prev]; copy[idx] = { ...copy[idx], ...j }; return copy
            })
          }else{
            // remove if unassigned or assigned elsewhere
            setJobs(prev => prev.filter(x=> x.id !== j.id))
          }
        }
      }catch(e){ console.warn('jobs ws parse', e) }
    },
    onClose: ()=> console.debug('ws closed: jobs')
  })

  useEffect(()=>{
    if(state.token) setAuthToken(state.token)
    const fetchJobs = async ()=>{
      try{
        const r = await api.get('/jobs/')
        const list = r.data.filter(j=> j.assigned_ambulance === state.ambulance_id)
        setJobs(list)
      }catch(e){ setError('Failed to fetch jobs') }
    }
    fetchJobs()
    const t = setInterval(fetchJobs,5000)

    return ()=>{ clearInterval(t) }
  },[state.token, state.ambulance_id])

  const accept = async (jobId)=>{
    try{
      await api.post('/driver-actions/accept/', { job_id: jobId })
      setJobs(jobs.map(j=> j.id===jobId? {...j, status:'accepted'}: j))
    }catch(e){ setError('Failed to accept job') }
  }

  if(!state.token) return <div className="card">Please login as driver via the Driver Login page.</div>

  return (
    <div className="card">
      <h2>Driver Console</h2>
      <p className="muted">Ambulance ID: {state.ambulance_id}</p>
      {error && <p className="error">{error}</p>}
      <h4>Assigned Jobs</h4>
      <table className="table">
        <thead><tr><th>ID</th><th>Caller</th><th>Pickup</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          {jobs.map(j=> (
            <tr key={j.id}><td>{j.id}</td><td>{j.caller_name}</td><td>{j.pickup && `${j.pickup.lat.toFixed(5)}, ${j.pickup.lng.toFixed(5)}`}</td><td>{j.status}</td><td>{j.status==='assigned' && <button className="btn primary" onClick={()=>accept(j.id)}>Accept</button>}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
