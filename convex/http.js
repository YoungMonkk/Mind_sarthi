import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { api } from "./_generated/api";

const http = httpRouter();

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Content-Type": "application/json",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: corsHeaders,
  });
}

function tokenFromRequest(request) {
  const authHeader = request.headers.get("authorization") || "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  return "";
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

async function handleOptions() {
  return new Response(null, {
    status: 204,
    headers: corsHeaders,
  });
}

function route(path, method, handler) {
  http.route({
    path,
    method,
    handler: httpAction(async (ctx, request) => {
      if (request.method === "OPTIONS") return handleOptions();
      try {
        return await handler(ctx, request);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        const status = message === "Unauthorized" ? 401 : message === "User not found" ? 404 : 400;
        return json({ error: message }, status);
      }
    }),
  });
}

route("/signup", "POST", async (ctx, request) => {
  const body = await readJson(request);
  const result = await ctx.runMutation(api.mindsaarthi.signup, body);
  return json(result, 201);
});

route("/login", "POST", async (ctx, request) => {
  const body = await readJson(request);
  const result = await ctx.runMutation(api.mindsaarthi.login, body);
  return json(result, 200);
});

route("/dashboard", "GET", async (ctx, request) => {
  const token = tokenFromRequest(request);
  const result = await ctx.runQuery(api.mindsaarthi.getDashboard, { token });
  return json(result);
});

route("/dashboard-bootstrap", "GET", async (ctx, request) => {
  const token = tokenFromRequest(request);
  const result = await ctx.runQuery(api.mindsaarthi.getDashboardBootstrap, { token });
  return json(result);
});

route("/user/profile", "GET", async (ctx, request) => {
  const token = tokenFromRequest(request);
  const result = await ctx.runQuery(api.mindsaarthi.getProfile, { token });
  return json(result);
});

route("/user/profile", "POST", async (ctx, request) => {
  const token = tokenFromRequest(request);
  const body = await readJson(request);
  const result = await ctx.runMutation(api.mindsaarthi.updateProfile, { token, ...body });
  return json(result);
});

route("/assessment/questions", "GET", async (ctx) => {
  const result = await ctx.runQuery(api.mindsaarthi.getAssessmentQuestions, {});
  return json(result);
});

route("/assessment/submit", "POST", async (ctx, request) => {
  const token = tokenFromRequest(request);
  const body = await readJson(request);
  const result = await ctx.runMutation(api.mindsaarthi.submitAssessment, {
    token,
    responses: body.responses || [],
  });
  return json(result);
});

route("/assessment/history", "GET", async (ctx, request) => {
  const token = tokenFromRequest(request);
  const result = await ctx.runQuery(api.mindsaarthi.getAssessmentHistory, { token });
  return json(result);
});

route("/daily-progress", "GET", async (ctx, request) => {
  const token = tokenFromRequest(request);
  const result = await ctx.runQuery(api.mindsaarthi.getDailyProgress, { token });
  return json(result);
});

route("/mark-task", "POST", async (ctx, request) => {
  const token = tokenFromRequest(request);
  const body = await readJson(request);
  const result = await ctx.runMutation(api.mindsaarthi.markTask, { token, ...body });
  return json(result);
});

route("/convex-health", "GET", async () => json({ ok: true, backend: "convex" }));

export default http;
