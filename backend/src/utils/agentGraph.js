import dotenv from "dotenv"
dotenv.config()
import { ChatGroq } from "@langchain/groq"
import { MessagesAnnotation, StateGraph } from '@langchain/langgraph'
import { ToolNode } from '@langchain/langgraph/prebuilt'
import { MongoDBSaver } from "@langchain/langgraph-checkpoint-mongodb";
import { MongoClient } from "mongodb";


const llm = new ChatGroq({
    model: "openai/gpt-oss-120b",
    temperature: 0,
    maxTokens: undefined,
    maxRetries: 2,
    // other params...
})

const client = new MongoClient(process.env.MONGODB_URI);
const checkpointer = new MongoDBSaver({ client, dbName: "langgraph" });

const chatNode = async (state) => {
    const response = await llm.invoke(state.messages)
    return {
        messages: [response]
    }
}

const toolNode = new ToolNode([])

const actionApprovalNode = () => { }

const routeFromChat = () => { }

const routeAfterApproval = () => { }


const workflow = new StateGraph(MessagesAnnotation).addNode("chatNode", chatNode).addNode("tools", toolNode).addNode("actionApprovalNode", actionApprovalNode).addEdge("__start__", "chatNode").addConditionalEdges("chatNode", routeFromChat).addEdge("tools", "chatNode").addConditionalEdges("actionApprovalNode", routeAfterApproval).addEdge("chatNode", "__end__")

const chatAgentGraph = workflow.compile({ checkpointer })