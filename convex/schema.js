import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    name: v.string(),
    email: v.string(),
    passwordHash: v.string(),
    passwordSalt: v.string(),
    anonymousMode: v.boolean(),
    crisisAlerts: v.boolean(),
    interests: v.array(v.string()),
    clinicalData: v.object({
      blood_group: v.string(),
      height: v.string(),
      weight: v.string(),
      heart_rate: v.string(),
      last_checkup: v.string(),
    }),
    emergencyContact: v.object({
      name: v.string(),
      phone: v.string(),
    }),
    hasCompletedAssessment: v.boolean(),
    createdAt: v.string(),
  }).index("by_email", ["email"]),

  sessions: defineTable({
    token: v.string(),
    userId: v.id("users"),
    createdAt: v.string(),
    expiresAt: v.string(),
  })
    .index("by_token", ["token"])
    .index("by_userId", ["userId"]),

  assessments: defineTable({
    userId: v.id("users"),
    responses: v.array(
      v.object({
        questionId: v.string(),
        value: v.number(),
      }),
    ),
    phq9Score: v.number(),
    gad7Score: v.number(),
    totalScore: v.number(),
    riskLevel: v.string(),
    aiInsight: v.string(),
    createdAt: v.string(),
  }).index("by_userId", ["userId"]),

  plans: defineTable({
    userId: v.id("users"),
    issueType: v.string(),
    createdAt: v.string(),
    plan: v.object({
      issue: v.string(),
      daily_routine: v.string(),
      tips: v.array(v.string()),
    }),
  }).index("by_userId", ["userId"]),

  dailyProgress: defineTable({
    userId: v.id("users"),
    updatedAt: v.string(),
    tasks: v.array(
      v.object({
        task_name: v.string(),
        completed: v.boolean(),
      }),
    ),
  }).index("by_userId", ["userId"]),

  analytics: defineTable({
    userId: v.id("users"),
    updatedAt: v.string(),
    chartData: v.array(
      v.object({
        date: v.string(),
        mood: v.number(),
        stress: v.number(),
      }),
    ),
    insights: v.object({
      stress_prod: v.string(),
    }),
  }).index("by_userId", ["userId"]),

  userInsights: defineTable({
    userId: v.id("users"),
    updatedAt: v.string(),
    dominantVibe: v.string(),
    clinicalInsight: v.string(),
    resilienceScore: v.number(),
    insight: v.string(),
  }).index("by_userId", ["userId"]),

  weeklyScores: defineTable({
    userId: v.id("users"),
    updatedAt: v.string(),
    score: v.number(),
    status: v.string(),
  }).index("by_userId", ["userId"]),

  reports: defineTable({
    userId: v.id("users"),
    sessionType: v.string(),
    riskLevel: v.string(),
    summary: v.string(),
    detectedIssues: v.string(),
    recommendations: v.string(),
    createdAt: v.string(),
  }).index("by_userId", ["userId"]),

  riskHistory: defineTable({
    userId: v.id("users"),
    userMessage: v.string(),
    timestamp: v.string(),
    alertSent: v.boolean(),
    locationShared: v.boolean(),
    hospitalSuggested: v.string(),
    doctorContact: v.string(),
  }).index("by_userId", ["userId"]),
});
