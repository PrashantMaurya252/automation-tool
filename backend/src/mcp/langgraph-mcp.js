import { MCPAdapter } from "@langchain/mcp-adapters";
import path from 'path'
import { fileURLToPath } from "node:url"

const _filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(_filename)
const serverPath = path.join(dirname, "server.js")

const adapter = new MCPAdapter({
    servers: {
        automate: { transport: "stdio", command: process.execPath, args: [serverPath] }
    }
});

export const getMcpTools = async () => {
    const tools = await adapter.listTools()
    console.log(tools.map(t => t.name))
    return tools
}

