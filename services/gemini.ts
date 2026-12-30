
import { GoogleGenAI, Type } from "@google/genai";
import { DetectedObject } from "../types";

/**
 * Analyzes an image to detect landscaping elements and their locations.
 */
export const analyzeScene = async (base64Image: string): Promise<DetectedObject[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const mimeMatch = base64Image.match(/^data:(image\/[a-zA-Z+]+);base64,/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const dataOnly = base64Image.split(',')[1] || base64Image;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-pro-preview',
      contents: {
        parts: [
          {
            inlineData: {
              data: dataOnly,
              mimeType: mimeType,
            },
          },
          {
            text: "Identify all distinct landscaping elements (plants, grass types, mulch, trees, shrubs, hardscaping). For each item found, provide its label and normalized bounding box coordinates [ymin, xmin, ymax, xmax] where values are 0-1000. Return only valid JSON.",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            elements: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  box_2d: {
                    type: Type.ARRAY,
                    items: { type: Type.NUMBER },
                    minItems: 4,
                    maxItems: 4
                  }
                },
                required: ["label", "box_2d"]
              }
            }
          }
        }
      }
    });

    const parsed = JSON.parse(response.text || '{"elements":[]}');
    return parsed.elements || [];
  } catch (error: any) {
    console.error("Analysis error:", error);
    if (error.message?.includes("Requested entity was not found")) throw new Error("KEY_NOT_FOUND");
    return [];
  }
};

/**
 * Uses Google Search grounding to provide expert landscaping advice.
 */
export const getLandscapingAdvice = async (query: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: query,
      config: {
        tools: [{ googleSearch: {} }],
        systemInstruction: "You are a world-class landscaping expert. Provide detailed advice on mulch, grass, flora, and hardscaping. Use Google Search to find current trends and regional specifics."
      },
    });
    
    return {
      text: response.text,
      sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
    };
  } catch (error) {
    console.error("Search error:", error);
    return { text: "I'm having trouble connecting to the neural archives. Please try again.", sources: [] };
  }
};

export const enhancePrompt = async (currentPrompt: string, scene: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-lite",
      contents: `You are a creative landscaping assistant. Enhance this brief landscaping idea into a detailed, descriptive prompt suitable for an AI image generator. Output ONLY the enhanced prompt text, no quotes, no extra chat. The scene is a ${scene}. Idea: ${currentPrompt || 'A beautiful garden'}`
    });
    return response.text || currentPrompt;
  } catch (error) {
    console.error("Enhance error:", error);
    return currentPrompt;
  }
};

export const generateNewScene = async (
  prompt: string, 
  aspectRatio: string = "16:9",
  quality: string = "flash",
  imageSize: string = "1K"
): Promise<string | null> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const modelId = quality === "pro" ? "gemini-3-pro-image-preview" : "gemini-3.1-flash-image-preview";
  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [{ text: `Professional architectural landscaping photography: ${prompt}. Highly detailed, photorealistic, beautiful lighting.` }],
      },
      config: {
        imageConfig: {
          aspectRatio,
          ...(quality === "pro" ? { imageSize } : {})
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }
  } catch (error: any) {
    console.error("Generation error:", error);
    if (error.message?.includes("Requested entity was not found")) throw new Error("KEY_NOT_FOUND");
    throw error;
  }
  return null;
};

export const editLandscapePhoto = async (
  base64Image: string, 
  prompt: string,
  aspectRatio: string = "16:9",
  quality: string = "flash",
  imageSize: string = "1K"
): Promise<string | null> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const modelId = quality === "pro" ? "gemini-3-pro-image-preview" : "gemini-3.1-flash-image-preview";
  
  const mimeMatch = base64Image.match(/^data:(image\/[a-zA-Z+]+);base64,/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const dataOnly = base64Image.split(',')[1] || base64Image;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          { inlineData: { data: dataOnly, mimeType: mimeType } },
          { text: `STRICT INSTRUCTION: Preserve the existing house, building, and architectural structure EXACTLY as it is. Do NOT modify windows, doors, roof, walls, or porch. ONLY edit the landscaping: replace the ground cover, grass, mulch, and add/change plants and trees as requested. Modification prompt: ${prompt}` },
        ],
      },
      config: { 
        imageConfig: { 
          aspectRatio,
          ...(quality === "pro" ? { imageSize } : {})
        } 
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    }
  } catch (error: any) {
    console.error("Editing error:", error);
    if (error.message?.includes("Requested entity was not found")) throw new Error("KEY_NOT_FOUND");
    throw error;
  }
  return null;
};
