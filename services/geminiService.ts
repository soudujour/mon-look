
import { GoogleGenAI, Modality } from '@google/genai';
import { Accessory } from '../types';
import { urlToImageResult } from '../utils/imageUtils';

export const tryOnAccessory = async (
  userImageData: string,
  userMimeType: string,
  accessories: Accessory[]
): Promise<string> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey || apiKey === "undefined") {
    throw new Error("Chave de API não configurada no ambiente.");
  }

  const ai = new GoogleGenAI({ apiKey });

  try {
    const parts = [];

    // 1. Imagem do Usuário com MIME Type real
    parts.push({
      inlineData: {
        mimeType: userMimeType,
        data: userImageData,
      },
    });

    // 2. Imagens dos Acessórios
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
            accessoryDescriptions.push(`Product: ${acc.type} "${acc.name}"`);
        } catch (e) {
            console.warn(`Falha no acessório: ${acc.name}`, e);
        }
    }

    if (parts.length < 2) {
        throw new Error("Não foi possível carregar as imagens dos acessórios.");
    }

    const promptText = `
      FASHION VTO TASK:
      You are a high-end digital stylist for "Du Jour Jewelry". 
      
      INSTRUCTION:
      Take the person in Image 1 and realistically place the jewelry from the subsequent images on them. 
      This is a professional fashion visualization.
      
      SPECIFICS:
      - Items to add: ${accessoryDescriptions.join(', ')}.
      - Quality: High realism, match skin lighting and shadows.
      - Safety: Professional jewelry try-on. Maintain the original image resolution and person's appearance.
      
      Return ONLY the final processed image.
    `;

    parts.push({ text: promptText });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: parts,
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    if (!response.candidates?.[0]?.content?.parts) {
        throw new Error("A IA não retornou uma imagem. Tente uma foto diferente ou com menos acessórios.");
    }

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return part.inlineData.data;
      }
    }

    throw new Error('A resposta não conteve dados de imagem.');
  } catch (error: any) {
    console.error('Erro na API Gemini:', error);
    const apiError = typeof error.message === 'string' ? error.message : JSON.stringify(error);
    
    if (apiError.includes('400')) {
        throw new Error("Erro de Processamento: A imagem enviada é muito grande ou incompatível. Tente tirar uma foto nova mais de perto.");
    }
    
    throw new Error(`Erro no Provador: ${apiError}`);
  }
};
