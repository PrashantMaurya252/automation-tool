import { HumanMessage } from "@langchain/core/messages"
import chatGraph from "../utils/chatGraph.js"
import { Agent } from "../models/agent.model.js"
import { createAgentGraph } from "../utils/agentGraph.js"



export const agentChat = async (req, res) => {

    try {
        const { message, agent } = req.body
        if (!message) {
            return res.status(400).json({ success: false, message: "Message required" })
        }


        const existingAgent = await Agent.findOne({ name: agent })
        if (!existingAgent) {
            return res.status(400).json({ success: false, message: "Agent not found" })
        }
        const threadId = `${req.user._id.toString()}:${existingAgent._id}`
        const graph = await createAgentGraph(existingAgent, req.user?._id)
        const result = await graph.invoke(
            {
                messages: [
                    new HumanMessage(message)
                ]
            },
            { configurable: { thread_id: threadId }, recursionLimit: 5 }
        )
        const lastMessage = result.messages[result.messages.length - 1].content
        return res.status(200).json({
            success: true, data: lastMessage,
            interrupted: Boolean(result?.__interrupt__?.length),
            interrupts: (result?.__interrupt__ || []).map((item) => ({
                id: item.id,
                value: item.value
            }))
        })
    } catch (error) {
        console.error("Agent Chat Error", error)
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        })
    }
}

export const chat = async (req, res) => {

    try {
        const { message } = req.body
        if (!message) {
            return res.status(400).json({ success: false, message: "Message required" })
        }
        const threadId = String(req.user?._id)
        const data = await chatGraph.invoke({
            messages: [
                new HumanMessage(message)
            ]
        },
            { configurable: { thread_id: threadId } }
        )

        const lastMessage = data.messages[data.messages.length - 1].content
        return res.status(200).json({ success: true, data: lastMessage })
    } catch (error) {
        console.error("Chat Error", error)
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        })
    }
}