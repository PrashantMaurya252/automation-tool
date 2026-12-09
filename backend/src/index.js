import dotenv from 'dotenv'
dotenv.config()
import express from 'express'
import { connectToDB } from './config/db.js'

const app = express()

const port = process.env.PORT || 8000

app.listen(port, () => {
    connectToDB()
    console.log("Port Started at port", port)
})