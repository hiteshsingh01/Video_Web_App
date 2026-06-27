import { Router, Request, Response, NextFunction } from "express";
import { GoogleGenAI, Type } from "@google/genai";
import { env } from "../config/env";
import { authenticate } from "../auth/auth.middleware";
import { detectMeta } from "../utils/meta";
import { prisma } from "../database/client";

const router = Router();

router.use(authenticate);

// Lazy init GoogleGenAI SDK to prevent app crashing if key is missing on startup
let ai: GoogleGenAI | null = null;
if (env.GEMINI_API_KEY && env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY") {
  try {
    ai = new GoogleGenAI({
      apiKey: env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    console.log("[AI] GoogleGenAI successfully configured for Phase 2.");
  } catch (err: any) {
    console.error("[AI] Failed to initialize Gemini API client:", err.message);
  }
}

const defaultAnalysis = {
  title: "How to Build a Modern SaaS Application in 2026",
  description: "In this comprehensive masterclass, we explore the step-by-step process of designing and coding a modern high-performance cloud-based SaaS product. Using Next.js, Framer Motion, and robust API endpoints, we create sleek Glassmorphism designs and optimize performance.\n\nTimestamps:\n00:00 Introduction\n01:30 Setup\n04:15 Core Code\n08:50 Final Deployment",
  tags: ["saas", "coding", "webdev", "typescript", "tailwindcss", "framer-motion", "nextjs", "react"],
  keywords: ["SaaS setup", "Glassmorphism UI", "Web Performance", "API Architecture", "Production ready"],
  thumbnailText: "BUILD SAAS IN 2026",
  thumbnailPrompt: "A high-tech digital workspace with blue neon ambient backlighting, glowing server arrays, a 3D glass computer monitor displaying elegant UI lines, cinematic atmospheric smoke, 8k resolution, photorealistic.",
  seoScore: 92,
  hook: "Most developers fail to build production-grade applications because they skip SOLID principles. Here is the blueprint to elevate your engineering.",
  summary: "This educational guide details building enterprise full-stack structures. It starts with setting clean system schemas and wraps up with scalable background timers and modern responsive designs.",
  transcript: "[0:00] Hey everyone, today we are building an enterprise SaaS application. [0:45] We will cover both frontend visual polish and backend data integrity. [1:30] Let's begin by configuring the developer workspace dependencies. [4:15] Notice how we modularize our state handlers to avoid memory leak conditions. [8:50] The server and routing layers are locked down with optimal safety standards. [10:15] Don't forget to like and subscribe for more premium developer blueprints!",
  chapters: [
    { time: "00:00", title: "Introduction & SaaS Blueprint" },
    { time: "01:30", title: "Setting Up Full-Stack Workspaces" },
    { time: "04:15", title: "Implementing High-Fidelity State Controllers" },
    { time: "08:50", title: "Configuring Express and Dev Middlewares" },
    { time: "10:15", title: "Conclusion and Final Review" }
  ],
  hashtags: ["#SaaS", "#WebDevelopment", "#TypeScript", "#CleanCode", "#TechTrends"]
};

router.post("/analyze", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { url, customTopic } = req.body;

    if (!url) {
      return res.status(400).json({ error: "Media URL is required." });
    }

    const platformInfo = detectMeta(url);

    // If SDK is not initialized, return rich mockup analysis instantly
    if (!ai) {
      const mockResult = {
        ...defaultAnalysis,
        title: `Optimized Analysis: ${platformInfo.site.toUpperCase()} Content`,
        seoScore: 85 + Math.floor(Math.random() * 15),
      };

      // Save request to database
      await prisma.aIRequest.create({
        data: {
          userId,
          url,
          prompt: customTopic || "Default analysis",
          response: JSON.stringify(mockResult),
        },
      });

      return res.json(mockResult);
    }

    const promptText = `You are an expert AI Video Producer and YouTube Growth Specialist.
Analyze this media URL from platform: '${platformInfo.site}' with category: '${platformInfo.category}':
URL: ${url}
${customTopic ? `Additional Context/Focus Topic: ${customTopic}` : ""}

Please extract or design standard creative metadata for this media. You must return a valid, well-structured JSON object matching the following structure:
{
  "title": "Clean, highly optimized, clickable title under 60 characters",
  "description": "Engaging, SEO-optimized, complete description with chapters details",
  "tags": ["array", "of", "8-10", "lowercase", "searchable", "tags"],
  "keywords": ["5", "essential", "SEO", "keywords"],
  "thumbnailText": "Bold text overlay idea for the thumbnail (3-4 words max)",
  "thumbnailPrompt": "A highly descriptive, artistic prompt to generate a gorgeous thumbnail image via Midjourney or Gemini",
  "seoScore": 95, // numerical score between 1 and 100 based on title and keyword strength
  "hook": "An absolute banger hook statement for the first 5 seconds to keep viewers from skipping",
  "summary": "A concise, 2-3 sentence executive summary of the media's core message",
  "transcript": "A short, simulated narrative or real transcript snippet of key highlights with timestamps",
  "chapters": [
    {"time": "00:00", "title": "Hook & Welcome"},
    {"time": "01:30", "title": "Core Problem Explained"},
    {"time": "04:00", "title": "The Ultimate Solution Walkthrough"},
    {"time": "08:15", "title": "Key Takeaways & Wrap-up"}
  ],
  "hashtags": ["#at", "#least", "#3", "#popular", "#hashtags"]
}

Be creative, high-fidelity, and perfectly professional.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: promptText,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
            keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            thumbnailText: { type: Type.STRING },
            thumbnailPrompt: { type: Type.STRING },
            seoScore: { type: Type.INTEGER },
            hook: { type: Type.STRING },
            summary: { type: Type.STRING },
            transcript: { type: Type.STRING },
            chapters: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  time: { type: Type.STRING },
                  title: { type: Type.STRING }
                },
                required: ["time", "title"]
              }
            },
            hashtags: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["title", "description", "tags", "keywords", "thumbnailText", "thumbnailPrompt", "seoScore", "hook", "summary", "transcript", "chapters", "hashtags"]
        }
      }
    });

    const text = response.text?.trim();
    if (text) {
      const result = JSON.parse(text);

      // Save to AI requests tracking database
      await prisma.aIRequest.create({
        data: {
          userId,
          url,
          prompt: customTopic,
          response: text,
        },
      });

      return res.json(result);
    }

    res.json(defaultAnalysis);
  } catch (error) {
    console.error("[AI] Error during analysis pipeline:", error);
    res.json(defaultAnalysis);
  }
});

export const aiRouter = router;
