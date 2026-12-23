
import React, { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Login from './pages/Login'
import { me } from './features/auth'
import { useDispatch, useSelector } from 'react-redux'
import { setUserData } from './redux/userSlice'
import Home from './pages/Home'
import Agents from './pages/Agents'
import Integration from './pages/Integration'
import CreateAgent from './pages/CreateAgent'
import { setAgents, setAgentsLoading } from './redux/agentSlice'

function App() {
  const dispatch = useDispatch()
  useEffect(() => {
    const fetch = async () => {
      try {
        const data = await me()
        dispatch(setUserData(data))
        console.log("Me Data", data)
      } catch (error) {
        console.error("Me Error", error)
      }
    }

    const fetchAgents = async () => {
      try {
        dispatch(setAgentsLoading(true))
        const data = await getAllAgents()

        dispatch(setAgents(data.data))
      } catch (error) {
        console.error("Fetch agents error", error)
      } finally {
        dispatch(setAgentsLoading(false))
      }
    }

    fetch()
    fetchAgents()
  }, [])

  const { userData } = useSelector(state => state.user)
  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={userData ? <Navigate to={"/"} /> : <Login />} />
          <Route path="/" element={userData ? <Home /> : <Navigate to={"/login"} />} />
          <Route path="/agents" element={userData ? <Agents /> : <Navigate to={"/login"} />} />
          <Route path="/integrations" element={userData ? <Integration /> : <Navigate to={"/login"} />} />
          <Route path="/agents/new" element={userData ? <CreateAgent /> : <Navigate to={"/login"} />} />
        </Routes>
      </BrowserRouter>
    </>
  )
}

export default App