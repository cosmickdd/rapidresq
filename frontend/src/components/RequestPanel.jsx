import React from 'react'

export default function RequestPanel({ hospitals, selectedHospital, onSelect, onRequest, loading }){
  return (
    <div className="request-panel">
      <h3 className="panel-title">Select nearest hospital</h3>
      <div className="panel-list" role="list">
        {hospitals.length === 0 && <div className="muted">No hospitals found nearby.</div>}
        {hospitals.map(h=> (
          <div key={h.id} className={`list-item ${selectedHospital && selectedHospital.id===h.id? 'selected':''}`} onClick={()=>onSelect(h)} role="listitem">
            <div className="item-main">
              <strong>{h.name}</strong>
              <div className="muted small">{h.lat.toFixed(5)}, {h.lng.toFixed(5)}</div>
            </div>
            <div className="item-action">{selectedHospital && selectedHospital.id===h.id? 'Selected' : 'Tap'}</div>
          </div>
        ))}
      </div>

      <div className="panel-actions">
        <button className="btn primary" onClick={onRequest} disabled={!selectedHospital || loading}>{loading? 'Requesting…' : 'Request Ambulance'}</button>
      </div>
    </div>
  )
}
