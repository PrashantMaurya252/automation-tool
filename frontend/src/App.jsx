
import React, { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Login from './pages/Login'
import { me } from './features/auth'
import { useDispatch, useSelector } from 'react-redux'
import { setUserData } from './redux/userSlice'
import Home from './pages/Home'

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

    fetch()
  }, [])

  const { userData } = useSelector(state => state.user)
  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={userData ? <Navigate to={"/"} /> : <Login />} />
          <Route path="/" element={userData ? <Home /> : <Navigate to={"/login"} />} />
        </Routes>
      </BrowserRouter>
    </>
  )
}

export default App