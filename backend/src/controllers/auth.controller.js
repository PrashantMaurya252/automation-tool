import { getAuth } from 'firebase-admin/auth'
import { app } from '../config/firebase.js'
import User from '../models/user.model.js'
import jwt from 'jsonwebtoken'


export const login = async (req, res) => {
    try {
        const { token } = req.body
        if (!token) {
            return res.status(400).json({
                success: false,
                message: "token not found"
            })
        }

        const decoded = await getAuth(app).verifyIdToken(token)
        const user = await User.findOneAndUpdate({ firebaseUid: decoded.uid },
            {
                $set: {
                    name: decoded.name,
                    email: decoded.email,
                    profilePicture: decoded.picture
                },
                $setOnInsert: {
                    firebaseUid: decoded.uid
                }
            },
            {
                upsert: true,
                returnDocument: "after"
            }
        )

        const accessToken = await jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' })
        res.cookie("accessToken", accessToken, {
            httpOnly: "true",
            secure: false,
            sameSite: "strict",
            maxAge: 7 * 24 * 60 * 60 * 1024
        })
        return res.status(200).json(user)
    } catch (error) {
        console.error("Login Error", error)
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        })
    }
}

export const logout = async (req, res) => {
    try {
        res.clearCookie("accessToken", accessToken, {
            httpOnly: "true",
            secure: false,
            sameSite: "strict",
            maxAge: 7 * 24 * 60 * 60 * 1024
        })
        return res.status(200).json({ message: "Logout successful" })
    } catch (error) {
        console.error("Logout Error", error)
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        })
    }

}

export const me = async (req, res) => {
    try {
        const user = req.user
        return res.status(200).json(user)
    } catch (error) {
        console.error("Me controller ", error)
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        })
    }
}