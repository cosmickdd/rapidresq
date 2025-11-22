import React, { useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { setAuthToken } from '../services/api'

function useQuery() {
  return new URLSearchParams(useLocation().search)
}

export default function SetAdminToken(){
  const navigate = useNavigate()
  const query = useQuery()

  useEffect(()=>{
    const t = query.get('token')
    if(t){
      localStorage.setItem('rr_admin_token', t)
      setAuthToken(t)
      // short delay for UX then redirect to admin
      setTimeout(()=> navigate('/admin'), 300)
    }else{
      // nothing provided — go to admin login
      navigate('/admin-login')
    }
  },[])

  return (
    <div className="card">
      <h3>Applying admin token…</h3>
      <p>If you were redirected here with a token, you will be sent to the Admin console shortly.</p>
    </div>
  )
}
