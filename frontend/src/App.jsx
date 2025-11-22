import React from 'react'
import { Routes, Route, Link } from 'react-router-dom'
import Home from './components/Home'
import Ambulances from './components/Ambulances'
import Jobs from './components/Jobs'
import JobForm from './components/JobForm'
import DriverLogin from './components/DriverLogin'
import Admin from './components/Admin'
import AdminLogin from './components/AdminLogin'
import SetAdminToken from './components/SetAdminToken'
import DriverPanel from './components/DriverPanel'
import Hospital from './components/Hospital'

import './styles.css'

export default function App(){
  return (
    <div className="app-root">
      <nav className="navbar">
        <div className="brand">RapidResQ</div>
        <div className="navlinks">
          <Link to="/">Home</Link>
          <Link to="/ambulances">Ambulances</Link>
          <Link to="/jobs">Jobs</Link>
          <Link to="/jobs/new">Create Job</Link>
          <Link to="/login">Driver Login</Link>
          <Link to="/driver">Driver</Link>
          <Link to="/hospital">Hospital</Link>
          <Link to="/admin">Admin</Link>
          <Link to="/admin-login">Admin Login</Link>
          <Link to="/set-admin-token">Apply Admin Token</Link>
        </div>
      </nav>
      <main className="container">
        <Routes>
          <Route path="/" element={<Home/>} />
          <Route path="/ambulances" element={<Ambulances/>} />
          <Route path="/jobs" element={<Jobs/>} />
          <Route path="/jobs/new" element={<JobForm/>} />
          <Route path="/login" element={<DriverLogin/>} />
          <Route path="/driver" element={<DriverPanel/>} />
          <Route path="/hospital" element={<Hospital/>} />
          <Route path="/admin" element={<Admin/>} />
          <Route path="/admin-login" element={<AdminLogin/>} />
          <Route path="/set-admin-token" element={<SetAdminToken/>} />
        </Routes>
      </main>
      <footer className="footer">© RapidResQ</footer>
    </div>
  )
}
