import React, {useEffect, useState} from 'react'
import api from '../services/api'

export default function Ambulances(){
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(()=>{
    api.get('/ambulances/').then(r=>{ setItems(r.data); setLoading(false)}).catch(()=>setLoading(false))
  },[])

  return (
    <div className="card">
      <h2>Ambulances</h2>
      {loading ? <p>Loading...</p> : (
        <table className="table">
          <thead><tr><th>ID</th><th>Identifier</th><th>Location</th><th>Available</th><th>Specialties</th></tr></thead>
          <tbody>
            {items.map(a=> (
              <tr key={a.id}>
                <td>{a.id}</td>
                <td>{a.identifier}</td>
                <td>{a.location ? `${a.location.lat.toFixed(5)}, ${a.location.lng.toFixed(5)}` : '—'}</td>
                <td>{a.is_available ? 'Yes' : 'No'}</td>
                <td>{(a.specialties || []).join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
