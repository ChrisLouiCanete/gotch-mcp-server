import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { GotchApiClient, GotchApiError } from "./api.js";

function ok(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}

function err(error: unknown) {
  const msg =
    error instanceof GotchApiError ? error.detail : String(error);
  return {
    content: [{ type: "text" as const, text: `Error: ${msg}` }],
    isError: true,
  };
}

export function registerTools(server: McpServer): void {
  // 1. create_task
  server.tool(
    "create_task",
    "Create a new task. AI generates everything from your prompt and automatically routes to the best marketplace: Serbiz (physical/local tasks, creative work) or MTurk (digital micro-tasks like labeling, surveys, transcription). Tasks are created as drafts by default — review the generated content and call publish_task to go live. Always show the generated title, description, marketplace, and location to the user and ask for confirmation before publishing. If the API returns a 400 error about missing location, ask the user for an address and retry with location_text. If budget_usd is omitted, the API returns a suggested price range instead of creating a task — show the range to the user and ask them to pick a budget, then call again with budget_usd. Free to use — the developer only pays when a worker is accepted.",
    {
      prompt: z
        .string()
        .min(10)
        .max(1000)
        .describe(
          "What you need done (10-1000 chars). Be specific about the task, location, skills needed, and timeline.",
        ),
      budget_usd: z
        .number()
        .min(5)
        .max(10000)
        .optional()
        .describe("How much to pay the worker in USD (5-10000). If omitted, returns a suggested price range instead of creating a task."),
      auto_publish: z
        .boolean()
        .default(false)
        .describe(
          "If true, task goes live immediately. If false (default), creates as draft for review.",
        ),
      location_text: z
        .string()
        .optional()
        .describe(
          "Location for in-person tasks (e.g. '123 Main St, San Francisco'). Omit for online/remote tasks.",
        ),
      auto_accept: z
        .boolean()
        .default(true)
        .describe(
          "If true (default), automatically accept qualified applicants based on scoring.",
        ),
      hustlers_needed: z
        .number()
        .min(1)
        .max(10)
        .default(1)
        .describe("Number of people needed (1-10, default 1)"),
      callback_url: z
        .string()
        .optional()
        .describe("HTTPS webhook URL for task lifecycle events"),
    },
    async ({ prompt, budget_usd, auto_publish, location_text, auto_accept, hustlers_needed, callback_url }) => {
      try {
        const api = new GotchApiClient();
        const body: Record<string, unknown> = {
          prompt,
          auto_publish,
          auto_accept,
          hustlers_needed,
        };
        if (budget_usd !== undefined) body.budget_usd = budget_usd;
        if (location_text) body.location_text = location_text;
        if (callback_url) body.callback_url = callback_url;
        const result = await api.post("/tasks", body);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  // 2. publish_task
  server.tool(
    "publish_task",
    "Publish a draft task to make it visible to workers on the Serbiz marketplace. Only call this after the user has reviewed and approved the AI-generated task details from create_task. The task's budget will be charged to the developer's card when a worker is accepted.",
    {
      task_id: z.string().describe("The task ID returned from create_task"),
    },
    async ({ task_id }) => {
      try {
        const api = new GotchApiClient();
        const result = await api.post(`/tasks/${task_id}/publish`);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  // 3. get_task
  server.tool(
    "get_task",
    "Get full details and current status of a task, including worker info (if accepted), application counts, earning status, timeline of events, and the AI-generated content. Use this to check on a specific task's progress.",
    {
      task_id: z.string().describe("The task ID to look up"),
    },
    async ({ task_id }) => {
      try {
        const api = new GotchApiClient();
        const result = await api.get(`/tasks/${task_id}`);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  // 4. list_tasks
  server.tool(
    "list_tasks",
    "List all your tasks with optional status filter. Returns task summaries (id, title, status, budget, application count). Use get_task for full details on a specific task.",
    {
      status: z
        .enum([
          "draft",
          "waiting_for_applicants",
          "in_progress",
          "completed",
          "cancelled",
        ])
        .optional()
        .describe("Filter by status"),
      page: z
        .number()
        .min(1)
        .default(1)
        .describe("Page number (default 1)"),
      per_page: z
        .number()
        .min(1)
        .max(100)
        .default(20)
        .describe("Results per page (1-100, default 20)"),
    },
    async ({ status, page, per_page }) => {
      try {
        const api = new GotchApiClient();
        const params: Record<string, string> = {
          page: String(page),
          per_page: String(per_page),
        };
        if (status) params.status = status;
        const result = await api.get("/tasks", params);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  // 5. send_message
  server.tool(
    "send_message",
    "Send a message to the worker on your task. Only works after a worker has been accepted and a chat exists. Free. Use this to coordinate task details, provide feedback, or communicate deadlines.",
    {
      task_id: z.string().describe("The task ID"),
      content: z
        .string()
        .max(2000)
        .describe("Message text (max 2000 characters)"),
    },
    async ({ task_id, content }) => {
      try {
        const api = new GotchApiClient();
        const result = await api.post(`/tasks/${task_id}/messages`, {
          content,
        });
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  // 6. get_messages
  server.tool(
    "get_messages",
    "Read messages from the task chat. Returns messages from both lister and worker, ordered chronologically. Free (no credit cost). Use this to see what the worker has said.",
    {
      task_id: z.string().describe("The task ID"),
      limit: z
        .number()
        .min(1)
        .max(200)
        .default(50)
        .describe("Max messages to return (1-200, default 50)"),
    },
    async ({ task_id, limit }) => {
      try {
        const api = new GotchApiClient();
        const result = await api.get(`/tasks/${task_id}/messages`, {
          limit: String(limit),
        });
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  // 7. release_payment
  server.tool(
    "release_payment",
    "Release payment to the worker after task completion. This transfers the escrowed funds to the worker's account. IMPORTANT: Always confirm with the user before releasing payment — this action is irreversible. Optionally include a rating (1-5 stars), feedback text, and tip.",
    {
      task_id: z.string().describe("The task ID"),
      rating: z
        .number()
        .min(1)
        .max(5)
        .optional()
        .describe("Rate the worker 1-5 stars"),
      feedback: z
        .string()
        .optional()
        .describe("Written feedback for the worker"),
      tip_usd: z
        .number()
        .min(0)
        .optional()
        .describe("Optional tip amount in USD"),
    },
    async ({ task_id, rating, feedback, tip_usd }) => {
      try {
        const api = new GotchApiClient();
        const body: Record<string, unknown> = {};
        if (rating !== undefined) body.rating = rating;
        if (feedback !== undefined) body.feedback = feedback;
        if (tip_usd !== undefined) body.tip_usd = tip_usd;
        const result = await api.post(
          `/tasks/${task_id}/release-payment`,
          body,
        );
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  // 8. cancel_task
  server.tool(
    "cancel_task",
    "Cancel a task. If a worker was accepted and payment is in escrow, refunds via Stripe. IMPORTANT: Always confirm with the user before cancelling — this action is irreversible.",
    {
      task_id: z.string().describe("The task ID to cancel"),
    },
    async ({ task_id }) => {
      try {
        const api = new GotchApiClient();
        const result = await api.post(`/tasks/${task_id}/cancel`);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  // 9. check_credits
  server.tool(
    "check_credits",
    "Check your account status and tier. The API is free to use — you only pay when a worker is accepted (budget + 10% fee charged to your card).",
    {},
    async () => {
      try {
        const api = new GotchApiClient();
        const result = await api.get("/credits");
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  // 10. check_updates
  server.tool(
    "check_updates",
    "Quick status check on a task — combines task details and recent messages into one response. Use this when the user asks 'any updates?', 'is it done?', 'what happened?', 'did anyone apply?'. Returns: task status, worker info (if accepted), and the last few messages.",
    {
      task_id: z.string().describe("The task ID to check"),
    },
    async ({ task_id }) => {
      try {
        const api = new GotchApiClient();
        const [task, messages] = await Promise.all([
          api.get(`/tasks/${task_id}`),
          api
            .get(`/tasks/${task_id}/messages`, { limit: "10" })
            .catch(() => ({ messages: [] })),
        ]);
        return ok({ task, recent_messages: messages });
      } catch (e) {
        return err(e);
      }
    },
  );

  // 11. search_hustlers
  server.tool(
    "search_hustlers",
    "Search for available workers on the Serbiz marketplace. Use this before posting a task to see who's available in a given area or category. Free.",
    {
      location: z
        .string()
        .optional()
        .describe("Filter by location (e.g. 'San Francisco')"),
      category: z
        .string()
        .optional()
        .describe(
          "Filter by category: outside_errands, business_support, household_chores, pet_sitting, beauty_wellness, tech_support, education_tutoring, creative_works, events_promotions, others",
        ),
      min_rating: z
        .number()
        .min(0)
        .max(5)
        .optional()
        .describe("Minimum rating filter (0-5)"),
      limit: z
        .number()
        .min(1)
        .max(50)
        .default(10)
        .describe("Max results to return (1-50, default 10)"),
    },
    async ({ location, category, min_rating, limit }) => {
      try {
        const api = new GotchApiClient();
        const params: Record<string, string> = {
          limit: String(limit),
        };
        if (location) params.location = location;
        if (category) params.category = category;
        if (min_rating !== undefined)
          params.min_rating = String(min_rating);
        const result = await api.get("/search/hustlers", params);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );
}
