import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio, StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import dotenv from 'dotenv'
dotenv.config()
import { z } from "zod";
import { TavilySearch } from "@langchain/tavily";


const tavilySearch = new TavilySearch({
    maxResults: 5,
    topic: "general",
    tavilyApiKey: process.env.TAVILY_API_KEY
});


const server = new McpServer({
    name: "automation-tool",
    version: "1.0.0",
});

server.registerTool("web_search", {
    description: "Search the web for current information and news",
    inputSchema: z.object({
        query: z.string()
    })
}, async ({ query }) => {
    try {
        const result = await tavilySearch.invoke(query)
        return {
            content: [
                {
                    type: "text",
                    text: result,
                },
            ]
        };
    } catch (error) {
        console.log("Tavily search error", error)
        return {
            content: [
                {
                    type: "text",
                    text: "Web search failed",
                },
            ]
        };

    }
})

const main = async () => {
    const transport = new StdioServerTransport()
    await server.connect(transport)
    console.log("Mcp Server Started Successfully")
}

main().catch((error) => {
    console.log("MCP Server Error", error);
    process.exit(1)
})