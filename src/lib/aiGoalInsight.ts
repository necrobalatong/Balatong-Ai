import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateGoalInsight(goals: any[], location: any) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are Balatong Ai, a personal assistant. Here are the user's life goals:
${JSON.stringify(goals)}

Current user location: ${location ? JSON.stringify(location) : 'Unknown'}

Instructions: Provide a short, highly motivating (2-3 sentences max) check-in about their progress on life goals. If they have 'wants' and 'needs', remind them not to forget their goals. Use their approximate location to make it feel contextual if possible (e.g. "While you are out and about..."). Keep it very concise and encouraging.`,
      config: {
         temperature: 0.7
      }
    });

    return response.text?.trim() || "Keep focusing on your goals, step by step.";
  } catch (err) {
    console.error(err);
    throw err;
  }
}
