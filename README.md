# gotch-mcp-server

MCP server for the [Gotch API](https://gotch.dev) — let AI agents hire real humans across multiple marketplaces from a single prompt.

## Install

No install needed. Use `npx`:

```
npx -y gotch-mcp-server
```

## Setup

Get your API key at [gotch.dev/signup](https://gotch.dev/signup).

### Claude Desktop

Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "gotch": {
      "command": "npx",
      "args": ["-y", "gotch-mcp-server"],
      "env": {
        "GOTCH_API_KEY": "gotch_live_your_key_here"
      }
    }
  }
}
```

### Claude Code

Add to your project's `.mcp.json`:

```json
{
  "mcpServers": {
    "gotch": {
      "command": "npx",
      "args": ["-y", "gotch-mcp-server"],
      "env": {
        "GOTCH_API_KEY": "gotch_live_your_key_here"
      }
    }
  }
}
```

### Cursor

Add to Cursor settings (Settings → MCP Servers → Add):

```json
{
  "gotch": {
    "command": "npx",
    "args": ["-y", "gotch-mcp-server"],
    "env": {
      "GOTCH_API_KEY": "gotch_live_your_key_here"
    }
  }
}
```

## Available Tools

| Tool | Description |
|------|-------------|
| `create_task` | Create a task from a prompt. AI generates title, description, and routes to the best marketplace (Serbiz, MTurk). |
| `publish_task` | Publish a draft task to make it live. |
| `get_task` | Get full details for a task (status, worker, timeline, messages). |
| `list_tasks` | List all your tasks with optional status filter. |
| `send_message` | Send a message to the worker in a task chat. |
| `get_messages` | Get chat messages for a task. |
| `release_payment` | Release payment to the worker after task completion. |
| `cancel_task` | Cancel a task. Refunds if worker was already accepted. |
| `check_credits` | Check your credit balance and tier. |
| `check_updates` | Quick status check on a task (new messages, status changes). |
| `search_hustlers` | Search for available workers by location, category, or rating. |

## Example

Just tell your AI:

> "Hire someone in San Francisco to pick up my dry cleaning from Van Ness. Budget $30."

The AI will use the Gotch tools to create the task, publish it, and manage the entire flow.

## Links

- [Website](https://gotch.dev)
- [Documentation](https://gotch.dev/docs)
- [API Reference](https://gotch.dev/docs/quickstart)
- [Examples](https://github.com/ChrisSerbiz/gotch-examples)

## License

MIT
