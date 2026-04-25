import { FunctionDeclaration, GoogleGenAI, Type } from "@google/genai";
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const addTaskDeclaration: FunctionDeclaration = {
  name: "addTask",
  description: "Adds a new task, habit, goal or grocery to the user's list. Use this whenever the user wants to remember something, set a reminder, or add something to their to-do list or groceries.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      title: {
        type: Type.STRING,
        description: "The name or title of the task. Ex: 'Buy eggs', 'Call mom'",
      },
      type: {
         type: Type.STRING,
         enum: ["task", "habit", "grocery", "goal"],
         description: "The type of the item. Use 'grocery' for food/items, 'habit' for recurring things, 'goal' for long term, 'task' for default.",
      },
      priority: {
        type: Type.STRING,
        enum: ["low", "medium", "high"],
        description: "The priority of the task. Default to medium if not specified.",
      }
    },
    required: ["title", "type", "priority"],
  },
};

// We will keep a simple conversation memory in memory for the session if needed, 
// but since the component unmounts we can just initialize a new simple exchange or use chat session.
// To keep it robust across quick interactions, we'll just instantiate a chat session per request or keep it stateless mode (stateless is fine for single commands).
// Actually, keeping a persistent Chat object in memory allows multi-turn conversations! Let's do that.

let currentChatSession: any = null;
let currentSessionUid: string | null = null;

export async function processVoiceCommand(userInput: string, userId: string): Promise<string> {
    if (!currentChatSession || currentSessionUid !== userId) {
        currentSessionUid = userId;
        currentChatSession = ai.chats.create({
            model: "gemini-3-flash-preview",
            config: {
                systemInstruction: "You are OmniTask, a helpful and concise personal AI assistant. Your user is currently in 'Talk Mode', likely driving or walking. Keep your verbal responses extremely brief, friendly, and to the point. If the user asks you to add a task, reminder, or grocery, ALWAYS call the 'addTask' function.",
                tools: [{ functionDeclarations: [addTaskDeclaration] }]
            }
        });
    }

    try {
        let response = await currentChatSession.sendMessage({ message: userInput });
        
        // Handle tool calls
        if (response.functionCalls && response.functionCalls.length > 0) {
            for (const call of response.functionCalls) {
                if (call.name === "addTask") {
                    const args = call.args as any;
                    
                    // Add to firestore
                    await addDoc(collection(db, 'users', userId, 'tasks'), {
                        title: args.title || "New Task",
                        type: args.type || "task",
                        priority: args.priority || "medium",
                        status: "pending",
                        aiSuggested: true,
                        createdAt: serverTimestamp(),
                        updatedAt: serverTimestamp(),
                    });
                     
                    // Send tool response back to model
                    response = await currentChatSession.sendMessage({
                        message: [{
                            functionResponse: {
                                name: "addTask",
                                response: { success: true }
                            }
                        }]
                    });
                }
            }
        }

        return response.text || "Done.";
    } catch (err) {
        console.error("AI Assistant error:", err);
        return "I encountered an error. Please try again.";
    }
}
