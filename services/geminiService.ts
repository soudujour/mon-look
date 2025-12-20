
import { GoogleGenAI } from '@google/genai';
import { Accessory } from '../types';
import { urlToImageResult } from '../utils/imageUtils';

/**
 * Serviço de Provador Virtual utilizando Gemini 2.5 Flash Image.
 * Este modelo é otimizado para tarefas de edição e sobreposição rápida.
 */
export const tryOnAccessory = async (
  userImageData: string,
  userMimeType: string,
  accessories: Accessory[]
): Promise<string> => {
  const apiKey = process.env.API_KEY;
  
  if (!apiKey || apiKey === "undefined") {
    throw new Error("Chave de API não detectada. Verifique as configurações do projeto.");
  }

  const ai = new GoogleGenAI({ apiKey });

  try {
    const parts = [];

    // 1. Imagem Base (A pessoa)
    parts.push({
      inlineData: {
        mimeType: userMimeType,
        data: userImageData,
      },
    });

    // 2. Referências dos Acessórios
    const accessoryDescriptions: string[] = [];
    for (const acc of accessories) {
        try {
            const res = await urlToImageResult(acc.imageUrl);
            parts.push({
                inlineData: {
                    mimeType: res.mimeType,
                    data: res.data,
                }
            });
            accessoryDescriptions.push(`${acc.type}: "${acc.name}"`);
        } catch (e) {
            console.warn(`Erro ao carregar ${acc.name}`);
        }
    }

    // Prompt otimizado para o modelo Flash
    const promptText = `
      TASK: Photorealistic jewelry overlay.
      IMAGE 1: User photo.
      FOLLOWING IMAGES: Accessories to try on.
      
      INSTRUCTIONS:
      - Place the accessories (${accessoryDescriptions.join(', ')}) on the person in Image 1.
      - Maintain natural lighting, reflections, and perspective.
      - Necklaces and Chokers go on the neck. Earrings on ears. Rings on fingers.
      - Keep the original person exactly as they are, just add the items.
      - Return ONLY the final high-resolution image.
    `;

    parts.push({ text: promptText });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image', // Modelo mais acessível e rápido
      contents: { parts },
      config: {
        imageConfig: { 
            aspectRatio: "1:1" 
        }
      },
    });

    if (!response.candidates?.[0]?.content?.parts) {
        throw new Error("O modelo não conseguiu gerar a imagem. Tente uma foto com fundo mais simples.");
    }

    const imagePart = response.candidates[0].content.parts.find(p => p.inlineData);
    if (!imagePart) throw new Error("Resposta da IA não contém dados de imagem.");

    return imagePart.inlineData.data;

  } catch (error: any) {
    console.error('Gemini Service Error:', error);
    
    if (error.message?.includes("403") || error.message?.includes("billing") || error.message?.includes("quota")) {
        throw new Error("Limite de cota excedido. Se o erro persistir, verifique se sua chave API está vinculada a um projeto com faturamento ativo no Google Cloud.");
    }
    
    throw new Error(error.message || "Erro inesperado ao simular acessório.");
  }
};
