import express from 'express'

import { protect } from '../middleware/protect.js'
import { createAgent, deleteAgent, getAgentById, getAllagents } from '../controllers/agent.controller.js'



const agentRouter = express.Router()

agentRouter.post("/create", protect, createAgent)
agentRouter.get("/all", protect, getAllagents)
agentRouter.get("/:id", protect, getAgentById)
agentRouter.delete("/:id", protect, deleteAgent)

export default agentRouter