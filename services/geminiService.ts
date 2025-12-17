
import { GoogleGenAI, Modality } from '@google/genai';
import { Accessory } from '../types';
import { urlToBase64 } from '../utils/imageUtils';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const tryOnAccessory = async (
  userImageBase64: string,
  accessories: Accessory[]
): Promise<string> => {
  try {
    const parts = [];

    // 1. Imagem do Usuário
    parts.push({
      inlineData: {
        mimeType: 'image/jpeg',
        data: userImageBase64,
      },
    });

    // 2. Imagens dos Acessórios
    const accessoryDescriptions: string[] = [];
    
    for (const acc of accessories) {
        const accBase64 = await urlToBase64(acc.imageUrl);
        parts.push({
            inlineData: {
                mimeType: 'image/jpeg',
                data: accBase64,
            }
        });
        accessoryDescriptions.push(`Type: ${acc.type}, Name: "${acc.name}"`);
    }

    // 3. Prompt VTO "Doppl Style" - Foco extremo em Fotorrealismo
    const promptText = `
      Act as a high-end Digital Retoucher and Virtual Try-On Engine for a luxury jewelry brand.
      
      INPUT:
      - Image 1: The Model (User).
      - Subsequent Images: The Jewelry Products.

      GOAL:
      Composite the jewelry onto the Model so perfectly that it looks like a raw photograph taken in a studio.

      STRICT VISUAL RULES:
      1. **NO HALLUCINATIONS**: Do not change the model's face, hair, makeup, or background. Only add the jewelry.
      2. **MATERIAL PHYSICS**: 
         - Gold must reflect the skin tone and ambient light.
         - Diamonds/Zircons must have sharp, bright specular highlights (scintillation).
      3. **SKIN INTERACTION**:
         - Cast realistic shadows *under* the jewelry onto the skin.
         - For rings: The metal must not look like a sticker; show slight skin compression if tight, or gaps if loose.
         - For necklaces: It must drape naturally over clavicles and muscles.
      4. **OCCLUSION**:
         - If hair or clothing covers the area where jewelry sits, the jewelry must be hidden behind it.
      
      OUTPUT:
      - Return ONLY the final image.
      - Maintain original resolution and aspect ratio.
      - The result must be indistinguishable from reality.
    `;

    parts.push({ text: promptText });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image', // Modelo otimizado para tarefas visuais rápidas e precisas
      contents: {
        parts: parts,
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return part.inlineData.data;
      }
    }

    throw new Error('Nenhuma imagem foi gerada na resposta.');
  } catch (error) {
    console.error('Erro ao chamar a API Gemini:', error);
    throw new Error('Não foi possível processar a imagem. Tente novamente em alguns instantes.');
  }
};
