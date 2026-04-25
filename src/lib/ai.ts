import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function processTaskImage(base64Image: string, mimeType: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          {
            text: "Extract task details from this image. Determine a good title, description, and an optional due date, and whether it's a task, grocery, or habit.",
          },
          {
            inlineData: {
              data: base64Image,
              mimeType: mimeType,
            },
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            type: { type: Type.STRING, enum: ["task", "grocery", "habit", "goal"], description: "Default is task" },
          },
          required: ["title", "description", "type"],
        },
      },
    });

    const jsonStr = response.text?.trim() || "{}";
    return JSON.parse(jsonStr);
  } catch (error) {
    console.error("Failed to process task image", error);
    throw error;
  }
}

export async function suggestPriorities(tasks: any[]) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Given the following tasks, assign a priority ('high', 'medium', 'low') and explain briefly why. Tasks: ${JSON.stringify(tasks)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              taskId: { type: Type.STRING },
              priority: { type: Type.STRING, enum: ["high", "medium", "low"] },
              reason: { type: Type.STRING },
            },
            required: ["taskId", "priority", "reason"],
          },
        },
      },
    });

    return JSON.parse(response.text?.trim() || "[]");
  } catch (err) {
    console.error(err);
    return [];
  }
}
