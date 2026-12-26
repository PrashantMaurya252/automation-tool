import { google } from "googleapis"
import { googleOAuthClient, scopes } from "../config/googleOAuth.js"
import jwt from 'jsonwebtoken'
import Integration from "../models/integration.model.js"

import { encrypt } from "../config/encrypt-decrypt.js"



export const connectGoogle = async (req, res) => {
    try {
        const userId = req.user._id

        const state = jwt.sign({
            userId,
            purpose: "google-oauth"
        }, process.env.JWT_SECRET, { expiresIn: "10m" })
        const url = googleOAuthClient.generateAuthUrl({
            access_type: "offline",
            scope: scopes,
            state,
            prompt: "consent"
        })

        return res.status(200).json({ success: true, data: url })
    } catch (error) {
        console.error("Connect Google Error", error)
        return res.status(500).json({ success: false, message: "Internal Server error" })
    }
}

export const googleCallback = async (req, res) => {
    try {
        const { code, state, error } = req.query
        if (error) {
            return res.status(400).json({ message: "Google Authorization Failed" })
        }

        const decoded = jwt.verify(state, process.env.JWT_SECRET)
        if (decoded.purpose !== "google-oauth" || !decoded.userId) {
            return res.status(400).json({ success: false, message: "Invalid oauth state" })
        }
        const { tokens } = await googleOAuthClient.getToken(code)
        googleOAuthClient.setCredentials(tokens)

        const oauth2 = google.oauth2({
            version: "v2",
            auth: googleOAuthClient
        })

        const { data: profile } = await oauth2.userinfo.get()
        if (!profile.id || !profile.email) {
            return res.status(400).json({ success: false, message: "Unable to identify google account" })
        }

        const filter = {
            userId: decoded.userId,
            provider: "google",
            providerAccountId: profile.id
        }

        let connection = await Integration.findOne(filter).select("+tokens.accessToken +tokens.refreshToken")
        if (!connection) {
            connection = new Integration({
                ...filter,
                services: [],
                tokens: {}
            })
        }

        connection.services = [
            ...new Set([
                ...(connection.services || []),
                "gmail",
                "google_calender"
            ])
        ]

        connection.account = {
            ...connection.account?.toObject?.(),
            email: profile.email,
            displayName: profile.name || ""
        }

        connection.scopes = tokens.scope ? tokens.scope.split(" ") : scopes
        if (tokens.access_token) {
            connection.tokens.accessToken = encrypt(tokens.access_token)
        }

        if (tokens.refresh_token) {
            connection.tokens.refreshToken = encrypt(tokens.refresh_token)
        }

        if (tokens.expiry_date) {
            connection.tokens.expiresAt = new Date(tokens.expiry_date)
        }

        connection.status = "connected"
        connection.connectedAt = new Date()
        await connection.save()

        return res.redirect(`${process.env.FRONTEND_URL}/integrations?google=connected`)
    } catch (error) {
        console.error("Google Callback Error", error)
        return res.status(500).json({ message: "Internal Server Error" })

    }
}



export const getIntegrations = async (req, res) => {
    try {
        const userId = req.user._id
        const integrations = await Integration.find({ userId, status: "connected" }).select("-tokens")
        const googleConnection = integrations.find((item) => item.provider === "google")

        return res.status(200).json({
            success: true,
            integrations: {
                gmail: {
                    connected: googleConnection?.services?.includes("gmail") || false,
                    email: googleConnection?.account?.email || null
                },
                google_calender: {
                    connected: googleConnection?.services?.includes("google_calender") || false,
                    email: googleConnection?.account?.email || null
                }
            }
        })
    } catch (error) {
        console.error("Get Integrations Error", error)
        return res.status(500).json({ message: "Internal Server Error" })
    }
}

export const disconnectGoogle = async (req, res) => {
    try {
        const userId = req.user._id
        const connection = await Integration.findOne({ userId, provider: "google" })
        if (!connection) {
            return res.status(400).json({ success: false, message: "Google connection not found" })
        }

        await Integration.deleteOne({ userId, _id: connection._id })

        return res.status(200).json({ success: true, message: "Google disconnected successfully" })
    } catch (error) {
        console.error("Disconnect Google Error", error)
        return res.status(500).json({ success: false, message: "Internal Server Error" })
    }
}