import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio, StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import dotenv from 'dotenv'
dotenv.config()
import { z } from "zod";
import { TavilySearch } from "@langchain/tavily";
import jwt from 'jsonwebtoken'
import { connectToDB } from "../config/db.js";
import Integration from "../models/integration.model.js";
import { decrypt } from "../config/encrypt-decrypt.js";
import { googleOAuthClient } from "../config/googleOAuth.js";
import { google } from "googleapis";




const tavilySearch = new TavilySearch({
    maxResults: 5,
    topic: "general",
    tavilyApiKey: process.env.TAVILY_API_KEY
});


const server = new McpServer({
    name: "automation-tool",
    version: "1.0.0",
});

const verifyAuthToken = (token) => {
    const payload = jwt.verify(token, process.env.MCP_AUTH_SECRET, {
        algorithms: ["HS256"],
        issuer: "automate-tool",
        audience: "automate-mcp"
    })

    return payload.sub
}

const getGoogleOauthClient = async (userId, service) => {
    await connectToDB()
    const integration = await Integration.findOne({ userId, provider: "google", services: service, status: "connected" }).select("+tokens.refreshToken")

    if (!integration || !integration.tokens.refreshToken) {
        throw new Error(`Google ${service} is not connected or its refresh token is unavailable `)
    }

    const refresh_token = decrypt(integration.tokens.refreshToken)
    const oauthClient = googleOAuthClient.setCredentials({ refresh_token })
    return oauthClient
}
// server.registerTool("web_search", {
//     description: "Search the web for current information and news such as weathers",
//     inputSchema: z.object({
//         query: z.string()
//     })
// }, async ({ query }) => {
//     console.log("\n========== MCP WEB SEARCH ==========")
//     console.log("Received query:", query)
//     try {
//         // console.log("Tavily instance:", tavilySearch)


//         const result = await tavilySearch.invoke(query)

//         console.log("Tavily Serach Result", result)
//         return {
//             content: [
//                 {
//                     type: "text",
//                     text: JSON.stringify(result),
//                 },
//             ]
//         };
//     } catch (error) {
//         console.log("Tavily search error", error)
//         console.error("========== TAVILY ERROR ==========")
//         console.error("Message:", error.message)
//         console.error("Stack:", error.stack)
//         console.error("Full error:", error)
//         return {
//             content: [
//                 {
//                     type: "text",
//                     text: "Web search failed",
//                 },
//             ]
//         };

//     }
// })

server.registerTool(
    "web_search",
    {
        description:
            "Search the web for current information, news, weather, and documentation.",
        inputSchema: z.object({
            query: z.string().min(1)
        })
    },
    async ({ query }) => {
        console.log("\n========== MCP WEB SEARCH ==========");
        console.log("Received query:", query);

        try {
            if (!process.env.TAVILY_API_KEY) {
                throw new Error("TAVILY_API_KEY is missing from environment variables");
            }

            const result = await tavilySearch.invoke({
                query
            });

            console.log("TAVILY SUCCESS:", result);

            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify(result)
                    }
                ]
            };
        } catch (error) {
            console.error("========== TAVILY ERROR ==========");
            console.error(error);

            return {
                isError: true,
                content: [
                    {
                        type: "text",
                        text: `Tavily search failed: ${error.message}`
                    }
                ]
            };
        }
    }
);

server.registerTool(
    "send_email",
    {
        description:
            "Send an email through the authenticated user's connected Gmail account. Only execute after explicit user approval",
        inputSchema: z.object({
            authToken: z.string().min(1),
            to: z.email(),
            subject: z.string().trim().min(1).max(200),
            body: z.string().trim().min(1).max(2000)
        })
    },
    async ({ authToken, to, subject, body }) => {


        try {
            const userId = verifyAuthToken(authToken)
            const oauthClient = await getGoogleOauthClient(userId, "gmail")
            const gmail = google.gmail({
                version: "v1",
                auth: oauthClient
            })

            const base64Subject = Buffer.from(subject, "utf-8").toString("base64");
            const encodedSubject = `=?utf-8?B?${base64Subject}?=`


            const emailLines = [
                `To: ${to}`,
                `Subject: ${encodedSubject}`,
                `MIME-Version: 1.0`,
                `Content-Type:text/plain; charset=utf-8`,
                `Content-Transfer-Encoding:7bit`,
                "",
                Buffer.from(body, "utf-8").toString("base64")
            ]

            const rawEmail = emailLines.join("\r\n");
            const encodedMessage = Buffer.from(rawEmail, "utf-8").toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")

            const response = await gmail.users.messages.send({
                userId: "me",
                requestBody: { raw: encodedMessage }
            })
        } catch (error) {


            return {
                isError: true,
                content: [
                    {
                        type: "text",
                        text: `Tavily search failed: ${error.message}`
                    }
                ]
            };
        }
    }
);

const main = async () => {
    const transport = new StdioServerTransport()
    await server.connect(transport)
    console.log("Mcp Server Started Successfully")
}

main().catch((error) => {
    console.log("MCP Server Error", error);
    process.exit(1)
})