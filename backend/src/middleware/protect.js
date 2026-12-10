import jwt from 'jsonwebtoken'
import User from '../models/user.model.js'


export const protect = async (req, res, next) => {
    try {
        const accessToken = req.cookies.accessToken
        if (!accessToken) {
            return res.status(401).json({ message: 'Unauthorized' })
        }

        const decoded = jwt.verify(accessToken, process.env.JWT_SECRET)
        const user = await User.findById(decoded.userId)
        if (!user) {
            return res.status(401).json({ message: 'User not found' })
        }
        req.user = user
        next()
    } catch (error) {
        console.log("Protect Middleware Error", error)
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        })
    }
}