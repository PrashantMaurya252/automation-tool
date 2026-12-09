import mongoose from "mongoose"

export const connectToDB = async()=>{
    try {
        mongoose.connect(process.env.MONGODB_URI)
        console.log("MongoDB connected")
    } catch (error) {
        console.error("DB Error",error)
        process.exit(1)
    }
}