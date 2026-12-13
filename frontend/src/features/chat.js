import api from "./api"




export const chat = async (message) => {
    try {
        const { data } = await api.post("/api/chat", { chat })

        return data
    } catch (error) {
        console.error(error)
    }
}