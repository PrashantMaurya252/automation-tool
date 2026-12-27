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

const getHeader = (headers = [], name) => {
    const header = headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())
    return header.value || ""
}

const getGoogleOauthClient = async (userId, service) => {
    await connectToDB()
    const integration = await Integration.findOne({ userId, provider: "google", services: service, status: "connected" }).select("+tokens.refreshToken")

    if (!integration || !integration.tokens.refreshToken) {
        throw new Error(`Google ${service} is not connected or its refresh token is unavailable `)
    }

    const refresh_token = decrypt(integration.tokens.refreshToken)
    const oauthClient = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        process.env.GOOGLE_REDIRECT_URI
    )

    oauthClient.setCredentials({
        refresh_token
    })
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
                `Content-Transfer-Encoding:base64`,
                "",
                Buffer.from(body, "utf-8").toString("base64")
            ]

            const rawEmail = emailLines.join("\r\n");
            const encodedMessage = Buffer.from(rawEmail, "utf-8").toString("base64url")

            const response = await gmail.users.messages.send({
                userId: "me",
                requestBody: { raw: encodedMessage }
            })

            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify({
                            success: true,
                            message: "Email sent successfully",
                            data: {
                                messageId: response?.data?.id,
                                recipient: to,
                                subject
                            }
                        })
                    }
                ]
            };
        } catch (error) {


            return {
                isError: true,
                content: [
                    {
                        type: "text",
                        text: `Sent email failed failed: ${error.message}`
                    }
                ]
            };
        }
    }
);

server.registerTool(
    "create_calender_event",
    {
        description:
            "Create an event in the authenticated user's primary Google Calendar. Resolve relative dates using current date. Default timezone: Asia/Kolkata",
        inputSchema: z.object({
            authToken: z.string().min(1),
            summary: z.string().trim().min(1).max(200),
            description: z.string().trim().max(5000).optional(),
            startDateTime: z.string().datetime({ offset: true }),
            endDateTime: z.string().datetime({ offset: true }),
            timeZone: z.string().trim().min(1).default("Asia/Kolkata")
        })
    },
    async ({ authToken, summary, description, startDateTime, endDateTime, timeZone }) => {


        try {
            const userId = verifyAuthToken(authToken)
            const oauthClient = await getGoogleOauthClient(userId, "google_calender")
            const start = new Date(startDateTime)
            const end = new Date(endDateTime)
            if (end <= start) {
                return {
                    content: [
                        {
                            type: "text",
                            text: "The event end time must be later than its start time."
                        }
                    ]
                }
            }

            if (start < new Date()) {
                return {
                    content: [
                        {
                            type: "text",
                            text: "The event start time must be in future"
                        }
                    ]
                }
            }
            const calender = google.calendar({
                version: "v3",
                auth: oauthClient
            })

            const response = await calender.events.insert({
                calendarId: "primary",
                requestBody: {
                    summary,
                    ...(description ? { description } : {}),
                    start: { dateTime: start.toISOString(), timeZone },
                    end: { dateTime: end.toISOString(), timeZone }
                }
            })



            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify({
                            success: true,
                            message: "Calendar event created successfully",
                            data: {
                                id: response?.data?.id,
                                summary: response.data.summary,
                                start: response.data.start,
                                end: response.data.end,
                                htmlLink: response.data.htmlLink
                            }
                        })
                    }
                ]
            };
        } catch (error) {


            return {
                isError: true,
                content: [
                    {
                        type: "text",
                        text: `Sent email failed failed: ${error.message}`
                    }
                ]
            };
        }
    }
);

server.registerTool(
    "list_email",
    {
        description:
            "List or search emails from the authenticated user's Gmail account",
        inputSchema: z.object({
            authToken: z.string().min(1),
            query: z.string().trim().max(500).default("in:inbox"),
            maxResults: z.number().int().min(1).max(25).optional()
        })
    },
    async ({ authToken, query, maxResults }) => {


        try {
            const userId = verifyAuthToken(authToken)
            const oauthClient = await getGoogleOauthClient(userId, "gmail")

            const gmail = google.gmail({
                version: "v1",
                auth: oauthClient
            })

            const listResponse = await gmail.users.messages.list({
                userId: "me",
                q: query,
                maxResults
            })

            const messagesRef = listResponse.data.messages || []

            const emails = await Promise.all(
                messagesRef.map(async (ref) => {
                    const response = await gmail.users.messages.get({
                        id: ref.id,
                        userId: "me",
                        format: "metadata",
                        metadataHeaders: ["From", "To", "Subject", "Date"]
                    })
                    const message = response?.data
                    const headers = message.payload?.headers || []
                    return {
                        id: message.id,
                        threadId: message.threadId,
                        from: getHeader(headers, "From"),
                        to: getHeader(headers, "To"),
                        subject: getHeader(headers, "Subject") || "(No subject)",
                        date: getHeader(headers, "Date"),
                        snippet: message.snippet || "",
                        unread: (message.labelIds || []).includes("UNREAD")
                    }
                })


            )


            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify({
                            success: true,
                            message: "Emailed successfully list",
                            data: {
                                query,
                                count: emails.length,
                                nextPageToken: listResponse.data.nextPageToken || null,
                                emails
                            }
                        })
                    }
                ]
            };
        } catch (error) {


            return {
                isError: true,
                content: [
                    {
                        type: "text",
                        text: `List emails failed failed: ${error.message}`
                    }
                ]
            };
        }
    }
);

server.registerTool(
    "list_calender_event",
    {
        description:
            "Retrieve events from the authenticated user's primary Google Calendar",
        inputSchema: z.object({
            authToken: z.string().min(1),
            timeMin: z.string().datetime({ offset: true }),
            timeMax: z.string().datetime({ offset: true }),
            maxResults: z.number().int().min(1).max(50).default(10)
        })
    },
    async ({ authToken, timeMin, timeMax, maxResults }) => {


        try {
            const userId = verifyAuthToken(authToken)
            const oauthClient = await getGoogleOauthClient(userId, "google_calender")
            const start = new Date(timeMin)
            const end = new Date(timeMax)
            if (end <= start) {
                return {
                    content: [
                        {
                            type: "text",
                            text: "The event end time must be later than its start time."
                        }
                    ]
                }
            }

            const calender = google.calendar({
                version: "v3",
                auth: oauthClient
            })

            const response = await calender.events.list({
                calendarId: "primary",
                timeMin: start.toISOString(),
                timeMax: end.toISOString(),
                maxResults,
                singleEvents: true,
                orderBy: "startTime"
            })

            const events = (response?.data?.items || []).map((event) => ({
                id: event.id,
                summary: event.summary || "no event title",
                description: event.description,
                start: event.start?.dateTime || event.start?.date || null,
                end: event?.end?.dateTime || event.end?.date || null,
                htmlLink: event.htmlLink || null,
                status: event.status
            }))



            return {
                content: [
                    {
                        type: "text",
                        text: JSON.stringify({
                            success: true,
                            message: "Calendar event fetched successfully",
                            data: {
                                count: events.length,
                                events
                            }
                        })
                    }
                ]
            };
        } catch (error) {


            return {
                isError: true,
                content: [
                    {
                        type: "text",
                        text: `Sent email failed failed: ${error.message}`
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