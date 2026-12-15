import api from "./api"


export const createAgent = async ({ name, knowledgeBase, instructions, tools }) => {
    try {
        const { data } = await api.post("/api/agents/create", { name, knowledgeBase, instructions, tools })
        return data
    } catch (error) {
        console.error("CreateAgent Error", error)
    }
}

export const getAllAgents = async () => {
    try {
        const { data } = await api.get("/api/agents/all")
        return data
    } catch (error) {
        console.error("Get All Agents Error", error)
        return error
    }
}

export const getAgent = async (id) => {
    try {
        const { data } = await api.get(`/api/agents/${id}`)
        return data
    } catch (error) {
        console.error("Get Agent Error", error)
    }
}

export const deleteAgent = async (id) => {
    try {
        const { data } = await api.delete(`/api/agents/${id}`)
        return data
    } catch (error) {
        console.error("delete Agent Error", error)
    }
}

