import api from "./api"




export const connectToGoogle = async () => {
    try {
        const { data } = await api.get("/api/integrations/google/connect")
        return data
    } catch (error) {
        console.error(error)
        return error
    }
}

export const disconnectGoogle = async () => {
    try {
        const { data } = await api.get("/api/integrations/google/disconnect")
        return data
    } catch (error) {
        console.error(error)
        return error
    }
}

export const googleCallback = async () => {
    try {
        const { data } = await api.get("/api/integrations/google/callback")
        return data
    } catch (error) {
        console.error(error)
        return error
    }
}

export const getAllIntegrations = async () => {
    try {
        const { data } = await api.get("/api/integrations/all")
        return data
    } catch (error) {
        console.error(error)
        return error
    }
}