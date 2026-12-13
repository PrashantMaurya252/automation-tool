import { getAllAgents } from '@/features/agent'
import React, { useEffect, useState } from 'react'

function Agents() {
  const [agents,setAgents] = useState([])
  const fetchAgents = async()=>{
    try {
      const data = await getAllAgents()
      setAgents(data)
    } catch (error) {
      console.error("Fetch agents error",error)
    }
  }

  useEffect(()=>{
    fetchAgents()
  },[])
  return (
    <div>Agents</div>
  )
}

export default Agents