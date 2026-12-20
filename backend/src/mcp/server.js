import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio, StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import dotenv from 'dotenv'
dotenv.config()
import { z } from "zod";
import { TavilySearch } from "@langchain/tavily";

console.log(
    "Tavily API key loaded:",
    Boolean(process.env.TAVILY_API_KEY)
);


const tavilySearch = new TavilySearch({
    maxResults: 5,
    topic: "general",
    tavilyApiKey: process.env.TAVILY_API_KEY
});


const server = new McpServer({
    name: "automation-tool",
    version: "1.0.0",
});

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

const main = async () => {
    const transport = new StdioServerTransport()
    await server.connect(transport)
    console.log("Mcp Server Started Successfully")
}

main().catch((error) => {
    console.log("MCP Server Error", error);
    process.exit(1)
})