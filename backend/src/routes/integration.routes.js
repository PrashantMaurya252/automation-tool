import express from 'express'

import { protect } from '../middleware/protect.js'
import { connectGoogle, disconnectGoogle, getIntegrations, googleCallback } from '../controllers/integration.controller.js'





const integrationRouter = express.Router()

integrationRouter.get("/google/connect", protect, connectGoogle)
integrationRouter.get("/google/callback", googleCallback)
integrationRouter.get("/google/disconnect", protect, disconnectGoogle)
integrationRouter.get("/all", protect, getIntegrations)


export default integrationRouter