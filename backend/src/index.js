import dotenv from 'dotenv'
dotenv.config()
import express from 'express'
import { connectToDB } from './config/db.js'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import loginRouter from './routes/auth.route.js'
import agentRouter from './routes/agent.routes.js'
import chatRouter from './routes/chat.routes.js'
import { getMcpTools } from './mcp/langgraph-mcp.js'
import integrationRouter from './routes/integration.routes.js'

const app = express()

const port = process.env.PORT || 8000


app.use(express.json())
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
}))

app.use(cookieParser())



app.use("/api/auth", loginRouter)
app.use("/api/agents", agentRouter)
app.use("/api/chat", chatRouter)
app.use("/api/integrations", integrationRouter)

app.listen(port, () => {
    connectToDB()
    console.log("Port Started at port", port)
})