import { Agent } from "../models/agent.model.js"

export const createAgent = async (req, res) => {
    try {
        const { name, knowledgeBase, instructions, tools } = req.body
        if (!name || !knowledgeBase || !instructions || !tools) {
            return res.status(400).json({ success: false, message: "send all details" })
        }
        const userId = req.user?._id
        const isAgentExist = await Agent.findOne({ name })
        if (isAgentExist) {
            return res.status(400).json({ success: false, message: "Agent name should unique" })
        }

        const agent = await Agent.create({ userId, name, knowledgeBase, instructions, tools })
        return res.status(201).json({ success: true, message: "Agent created successfully", data: agent })
    } catch (error) {
        console.error("Create Agent error", error)
        return res.status(500).json({ success: false, message: "Internal Server Error" })
    }
}


export const getAllagents = async (req, res) => {
    try {


        const userId = req.user?._id

        const agents = await Agent.find({ userId })
        return res.status(200).json({ success: true, message: "All agents fetched successfully", data: agents })
    } catch (error) {
        console.error("get all agents error", error)
        return res.status(500).json({ success: false, message: "Internal Server Error" })
    }
}


export const getAgentById = async (req, res) => {
    try {

        const agentId = req.params?.id
        const userId = req.user?._id

        const agent = await Agent.findById(agentId)
        return res.status(200).json({ success: true, message: "agents fetched successfully", data: agent })
    } catch (error) {
        console.error("get agent by id error", error)
        return res.status(500).json({ success: false, message: "Internal Server Error" })
    }
}

export const deleteAgent = async (req, res) => {
    try {

        const agentId = req.params?.id


        const agent = await Agent.findByIdAndDelete(agentId)
        return res.status(200).json({ success: true, message: "agents deleted successfully" })
    } catch (error) {
        console.error("delete agent by id error", error)
        return res.status(500).json({ success: false, message: "Internal Server Error" })
    }
}