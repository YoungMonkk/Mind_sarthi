import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

const assessmentQuestions = [
  { id: "q1", text: "Little interest or pleasure in doing things?", category: "Mood" },
  { id: "q2", text: "Feeling down, depressed, or hopeless?", category: "Mood" },
  { id: "q3", text: "Trouble falling or staying asleep, or sleeping too much?", category: "Sleep" },
  { id: "q4", text: "Feeling tired or having little energy?", category: "Energy" },
  { id: "q5", text: "Poor appetite or overeating?", category: "Appetite" },
];

const defaultClinicalData = {
  blood_group: "B+",
  height: "178",
  weight: "72",
  heart_rate: "74",
  last_checkup: "Sep 24, 2026",
};

const defaultEmergencyContact = {
  name: "Guardian",
  phone: "+91 90799 68792",
};

const defaultTasks = [
  { task_name: "Morning breathing reset", completed: false },
  { task_name: "10-minute mindful walk", completed: false },
  { task_name: "Journal one emotional trigger", completed: false },
];

const defaultChartData = [
  { date: "Day 1", mood: 68, stress: 35 },
  { date: "Day 2", mood: 72, stress: 30 },
  { date: "Day 3", mood: 75, stress: 28 },
  { date: "Day 4", mood: 70, stress: 33 },
  { date: "Day 5", mood: 78, stress: 25 },
  { date: "Day 6", mood: 80, stress: 22 },
  { date: "Day 7", mood: 82, stress: 20 },
];

function nowIso() {
  return new Date().toISOString();
}

function displayDate(iso) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

function sessionExpiry() {
  return new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString();
}

async function sha256(input) {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function hashPassword(password, salt) {
  return sha256(`${salt}:${password}`);
}

async function getUserByToken(ctx, token) {
  if (!token) return null;
  const session = await ctx.db
    .query("sessions")
    .withIndex("by_token", (q) => q.eq("token", token))
    .unique();
  if (!session) return null;
  return ctx.db.get(session.userId);
}

async function ensureUserScaffold(ctx, userId, userName) {
  const createdAt = nowIso();

  const existingProgress = await ctx.db
    .query("dailyProgress")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .unique();
  if (!existingProgress) {
    await ctx.db.insert("dailyProgress", {
      userId,
      updatedAt: createdAt,
      tasks: defaultTasks,
    });
  }

  const existingAnalytics = await ctx.db
    .query("analytics")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .unique();
  if (!existingAnalytics) {
    await ctx.db.insert("analytics", {
      userId,
      updatedAt: createdAt,
      chartData: defaultChartData,
      insights: {
        stress_prod: "Your stress is trending down as daily consistency improves.",
      },
    });
  }

  const existingInsight = await ctx.db
    .query("userInsights")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .unique();
  if (!existingInsight) {
    await ctx.db.insert("userInsights", {
      userId,
      updatedAt: createdAt,
      dominantVibe: "Stabilizing",
      clinicalInsight: "Early signals suggest you respond well to routine and gentle daily structure.",
      resilienceScore: 70,
      insight: "Behavioral baseline active. Your profile will sharpen as more check-ins arrive.",
    });
  }

  const existingWeekly = await ctx.db
    .query("weeklyScores")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .unique();
  if (!existingWeekly) {
    await ctx.db.insert("weeklyScores", {
      userId,
      updatedAt: createdAt,
      score: 72,
      status: "Stable",
    });
  }

  const existingPlan = await ctx.db
    .query("plans")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .collect();
  if (existingPlan.length === 0) {
    await ctx.db.insert("plans", {
      userId,
      issueType: "emotional_balance",
      createdAt: displayDate(createdAt),
      plan: {
        issue: "Emotional Balance",
        daily_routine: `${userName.split(" ")[0] || "User"}, start with a short breathing reset, one light walk, and one reflection entry each day.`,
        tips: [
          "Pause for 3 deep breaths before reacting to stress.",
          "Walk for 10 minutes after long sitting periods.",
          "Write one emotion and one trigger every evening.",
        ],
      },
    });
  }
}

function serializeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    has_completed_assessment: user.hasCompletedAssessment,
  };
}

function profileResponse(user) {
  return {
    name: user.name,
    email: user.email,
    anonymous_mode: user.anonymousMode,
    crisis_alerts: user.crisisAlerts,
    interests: user.interests,
    patient_id: `#${String(user._id).slice(-4).toUpperCase()}`,
    clinical_data: user.clinicalData,
    emergency_contact: user.emergencyContact,
  };
}

export const signup = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();
    if (existingUser) {
      throw new Error("Email already exists");
    }

    const salt = crypto.randomUUID();
    const passwordHash = await hashPassword(args.password, salt);
    const userId = await ctx.db.insert("users", {
      name: args.name.trim(),
      email,
      passwordHash,
      passwordSalt: salt,
      anonymousMode: false,
      crisisAlerts: true,
      interests: [],
      clinicalData: defaultClinicalData,
      emergencyContact: defaultEmergencyContact,
      hasCompletedAssessment: false,
      createdAt: nowIso(),
    });

    await ensureUserScaffold(ctx, userId, args.name.trim());

    return { message: "User created successfully" };
  },
});

export const login = mutation({
  args: {
    email: v.string(),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();

    if (!user) {
      throw new Error("Invalid email or password");
    }

    const passwordHash = await hashPassword(args.password, user.passwordSalt);
    if (passwordHash !== user.passwordHash) {
      throw new Error("Invalid email or password");
    }

    const token = `${crypto.randomUUID()}${crypto.randomUUID().replace(/-/g, "")}`;
    await ctx.db.insert("sessions", {
      token,
      userId: user._id,
      createdAt: nowIso(),
      expiresAt: sessionExpiry(),
    });

    return {
      token,
      user: serializeUser(user),
    };
  },
});

export const getProfile = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const user = await getUserByToken(ctx, args.token);
    if (!user) throw new Error("Unauthorized");
    return profileResponse(user);
  },
});

export const updateProfile = mutation({
  args: {
    token: v.string(),
    name: v.optional(v.string()),
    anonymous_mode: v.optional(v.boolean()),
    crisis_alerts: v.optional(v.boolean()),
    interests: v.optional(v.array(v.string())),
    clinical_data: v.optional(
      v.object({
        blood_group: v.string(),
        height: v.string(),
        weight: v.string(),
        heart_rate: v.string(),
        last_checkup: v.optional(v.string()),
      }),
    ),
    emergency_contact: v.optional(
      v.object({
        name: v.string(),
        phone: v.string(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const user = await getUserByToken(ctx, args.token);
    if (!user) throw new Error("Unauthorized");

    const patch = {};
    if (args.name !== undefined) patch.name = args.name.trim();
    if (args.anonymous_mode !== undefined) patch.anonymousMode = args.anonymous_mode;
    if (args.crisis_alerts !== undefined) patch.crisisAlerts = args.crisis_alerts;
    if (args.interests !== undefined) patch.interests = args.interests;
    if (args.clinical_data !== undefined) {
      patch.clinicalData = {
        ...user.clinicalData,
        ...args.clinical_data,
        last_checkup: args.clinical_data.last_checkup || user.clinicalData.last_checkup,
      };
    }
    if (args.emergency_contact !== undefined) patch.emergencyContact = args.emergency_contact;

    await ctx.db.patch(user._id, patch);
    const freshUser = await ctx.db.get(user._id);
    return {
      success: true,
      message: "Profile synced successfully!",
      profile: profileResponse(freshUser),
    };
  },
});

export const getDashboard = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const user = await getUserByToken(ctx, args.token);
    if (!user) throw new Error("Unauthorized");

    const assessments = await ctx.db
      .query("assessments")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();
    const analytics = await ctx.db
      .query("analytics")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .unique();
    const weeklyScore = await ctx.db
      .query("weeklyScores")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .unique();

    const latestAssessment = assessments[assessments.length - 1];
    const latestRisk = latestAssessment?.riskLevel || "Low";
    const score = weeklyScore?.score || 72;

    return {
      name: user.name,
      has_completed_assessment: user.hasCompletedAssessment,
      latest_risk: latestRisk,
      mood_history: analytics?.chartData || defaultChartData,
      md_score: score,
      health_trajectory: Array.from({ length: 7 }, (_, index) => ({
        day: `D+${index + 1}`,
        score: Math.max(10, Math.min(100, score + index - 2)),
      })),
      triage_summary:
        latestRisk === "High"
          ? "Clinical attention recommended. Your recent signals show elevated strain."
          : latestRisk === "Moderate"
            ? "You are carrying moderate emotional load. Gentle structure is recommended."
            : "Predictive intelligence indicates stable baseline with room to strengthen resilience.",
    };
  },
});

export const getAssessmentQuestions = query({
  args: {},
  handler: async () => assessmentQuestions,
});

export const submitAssessment = mutation({
  args: {
    token: v.string(),
    responses: v.array(
      v.object({
        questionId: v.string(),
        value: v.number(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const user = await getUserByToken(ctx, args.token);
    if (!user) throw new Error("Unauthorized");

    const totalScore = args.responses.reduce((sum, response) => sum + response.value, 0);
    const phq9Score = totalScore;
    const gad7Score = 0;

    let riskLevel = "Low";
    if (totalScore >= 12) riskLevel = "High";
    else if (totalScore >= 7) riskLevel = "Moderate";

    const aiInsight =
      riskLevel === "High"
        ? "Your answers show strong distress markers. Reach for support and reduce pressure today."
        : riskLevel === "Moderate"
          ? "Your baseline shows meaningful strain. Small routines and rest can help stabilize your week."
          : "Your baseline looks steady. Keep building consistency around sleep, movement, and reflection.";

    await ctx.db.insert("assessments", {
      userId: user._id,
      responses: args.responses,
      phq9Score,
      gad7Score,
      totalScore,
      riskLevel,
      aiInsight,
      createdAt: nowIso(),
    });

    await ctx.db.patch(user._id, { hasCompletedAssessment: true });

    const analytics = await ctx.db
      .query("analytics")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .unique();
    if (analytics) {
      const mood = Math.max(20, 100 - totalScore * 6);
      const stress = Math.min(95, 20 + totalScore * 5);
      const nextChart = [
        ...analytics.chartData.slice(-6),
        { date: displayDate(nowIso()), mood, stress },
      ];
      await ctx.db.patch(analytics._id, {
        chartData: nextChart,
        updatedAt: nowIso(),
      });
    }

    const weeklyScore = await ctx.db
      .query("weeklyScores")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .unique();
    const nextScore = Math.max(10, 100 - totalScore * 6);
    const nextStatus = nextScore >= 75 ? "Stable" : nextScore >= 55 ? "Watchful" : "Needs Support";
    if (weeklyScore) {
      await ctx.db.patch(weeklyScore._id, {
        score: nextScore,
        status: nextStatus,
        updatedAt: nowIso(),
      });
    }

    if (riskLevel === "High") {
      await ctx.db.insert("riskHistory", {
        userId: user._id,
        userMessage: "Initial assessment flagged high-risk baseline.",
        timestamp: displayDate(nowIso()),
        alertSent: false,
        locationShared: false,
        hospitalSuggested: "Nearest Medical Center Logged",
        doctorContact: "On-Call Counselor Alerted",
      });
    }

    return {
      status: "success",
      score: totalScore,
      risk_level: riskLevel,
      ai_insight: aiInsight,
    };
  },
});

export const getAssessmentHistory = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const user = await getUserByToken(ctx, args.token);
    if (!user) throw new Error("Unauthorized");

    const assessments = await ctx.db
      .query("assessments")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();

    return assessments.map((item) => ({
      _id: item._id,
      timestamp: displayDate(item.createdAt),
      phq9_score: item.phq9Score,
      gad7_score: item.gad7Score,
      total_score: item.totalScore,
      risk_level: item.riskLevel,
      ai_insight: item.aiInsight,
    }));
  },
});

export const getDashboardBootstrap = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const user = await getUserByToken(ctx, args.token);
    if (!user) throw new Error("Unauthorized");

    const plans = await ctx.db
      .query("plans")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();
    const riskHistory = await ctx.db
      .query("riskHistory")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();
    const dailyProgress = await ctx.db
      .query("dailyProgress")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .unique();
    const analytics = await ctx.db
      .query("analytics")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .unique();
    const userInsights = await ctx.db
      .query("userInsights")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .unique();
    const weeklyScore = await ctx.db
      .query("weeklyScores")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .unique();

    return {
      reports: [],
      plans: plans.map((plan) => ({
        _id: plan._id,
        issue_type: plan.issueType,
        created_at: plan.createdAt,
        plan: plan.plan,
      })),
      risks: riskHistory.map((risk) => ({
        _id: risk._id,
        timestamp: risk.timestamp,
        user_message: risk.userMessage,
        alert_sent: risk.alertSent,
        location_shared: risk.locationShared,
        hospital_suggested: risk.hospitalSuggested,
        doctor_contact: risk.doctorContact,
      })),
      progress: dailyProgress || { tasks: defaultTasks },
      analytics: analytics || {
        chart_data: defaultChartData,
        insights: { stress_prod: "Your emotional metrics will sharpen as more check-ins arrive." },
      },
      userInsights: userInsights
        ? {
            dominant_vibe: userInsights.dominantVibe,
            clinical_insight: userInsights.clinicalInsight,
            resilience_score: userInsights.resilienceScore,
            insight: userInsights.insight,
          }
        : null,
      weeklyScore: weeklyScore || { score: 72, status: "Stable" },
    };
  },
});

export const getDailyProgress = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const user = await getUserByToken(ctx, args.token);
    if (!user) throw new Error("Unauthorized");
    const progress = await ctx.db
      .query("dailyProgress")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .unique();
    return progress || { tasks: defaultTasks };
  },
});

export const markTask = mutation({
  args: {
    token: v.string(),
    task_name: v.string(),
    completed: v.boolean(),
  },
  handler: async (ctx, args) => {
    const user = await getUserByToken(ctx, args.token);
    if (!user) throw new Error("Unauthorized");

    const progress = await ctx.db
      .query("dailyProgress")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .unique();

    if (!progress) {
      await ctx.db.insert("dailyProgress", {
        userId: user._id,
        updatedAt: nowIso(),
        tasks: defaultTasks.map((task) =>
          task.task_name === args.task_name ? { ...task, completed: args.completed } : task,
        ),
      });
      return { success: true };
    }

    const nextTasks = progress.tasks.map((task) =>
      task.task_name === args.task_name ? { ...task, completed: args.completed } : task,
    );
    await ctx.db.patch(progress._id, { tasks: nextTasks, updatedAt: nowIso() });
    return { success: true };
  },
});
