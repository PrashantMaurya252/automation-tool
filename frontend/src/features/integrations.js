import api from "./api"




export const connectToGoogle = async () => {
    try {
        const { data } = await api.get("/api/integration/google/connect")
        return data
    } catch (error) {
        console.error(error)
        return error
    }
}

export const disconnectGoogle = async () => {
    try {
        const { data } = await api.get("/api/integration/google/disconnect")
        return data
    } catch (error) {
        console.error(error)
        return error
    }
}

export const googleCallback = async () => {
    try {
        const { data } = await api.get("/api/integration/google/callback")
        return data
    } catch (error) {
        console.error(error)
        return error
    }
}

export const getAllIntegrations = async () => {
    try {
        const { data } = await api.get("/api/integration/all")
        return data
    } catch (error) {
        console.error(error)
        return error
    }
}