import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { KaryakartaApiClient } from "./client.js";
import { readConfigFromEnv, type KaryakartaMcpConfig } from "./config.js";
import { createToolDefinitions } from "./tools.js";

export function createKaryakartaMcpServer(config: KaryakartaMcpConfig = readConfigFromEnv()) {
  const server = new McpServer({
    name: "karyakarta",
    version: "0.1.0",
  });

  const client = new KaryakartaApiClient(config);
  const tools = createToolDefinitions(client);
  for (const tool of tools) {
    server.tool(tool.name, tool.description, tool.schema.shape, tool.execute);
  }

  return {
    server,
    tools,
    client,
  };
}

export async function runServer(config: KaryakartaMcpConfig = readConfigFromEnv()) {
  const { server } = createKaryakartaMcpServer(config);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
