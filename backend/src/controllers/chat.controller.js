import { HumanMessage } from "@langchain/core/messages"
import chatGraph from "../utils/chatGraph.js"



export const agentChat = async (req, res) => {

    try {
        const { message, agent } = req.body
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