
import { Accessory, AccessoryType } from '../types';
import { ACCESSORIES } from '../constants';

export interface ProductResult {
    products: Accessory[];
    isLive: boolean;
    storeName?: string;
}

/**
 * Serviço responsável por sincronizar os produtos com a Nuvemshop.
 * Ele tenta buscar o XML de produtos da loja ativa.
 */
export const getProducts = async (): Promise<ProductResult> => {
  const TIMEOUT_MS = 6000; 

  try {
    // 1. Identificar a Loja (Pode vir via URL param ou via domínio atual)
    const urlParams = new URLSearchParams(window.location.search);
    const storeFromUrl = urlParams.get('store_domain');
    
    // Domínio padrão da Du Jour ou o domínio onde o app está rodando
    const CURRENT_DOMAIN = storeFromUrl || window.location.hostname.replace('www.', '') || 'soudujour.com.br';
    
    // Na Nuvemshop, o feed de Google Shopping costuma estar nesta rota:
    const FEED_URL = `https://www.${CURRENT_DOMAIN}/xml-google-shopping`;
    
    // Verificamos se estamos rodando no mesmo domínio para evitar CORS desnecessário
    const isSameOrigin = window.location.hostname.includes(CURRENT_DOMAIN);

    // Se não for a mesma origem, precisamos do proxy para ler o XML
    const finalUrl = isSameOrigin
        ? `${FEED_URL}?t=${Date.now()}`
        : `https://api.allorigins.win/raw?url=${encodeURIComponent(FEED_URL)}`;

    console.log(`Sincronizando com Nuvemshop: ${CURRENT_DOMAIN}`);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    const response = await fetch(finalUrl, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) throw new Error(`Status ${response.status}`);

    const xmlText = await response.text();
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlText, "text/xml");
    
    if (xmlDoc.getElementsByTagName("parsererror").length > 0) {
        throw new Error("Erro ao processar feed da Nuvemshop.");
    }

    const items = xmlDoc.getElementsByTagName("item");
    const products: Accessory[] = [];

    // Helper para extrair valores de tags (lidando com namespaces g:)
    const getVal = (el: Element, tag: string) => {
        const standard = el.getElementsByTagName(tag)[0]?.textContent;
        if (standard) return standard;
        const google = el.getElementsByTagName(`g:${tag}`)[0]?.textContent;
        return google || null;
    };

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const title = getVal(item, 'title');
      const imageUrl = getVal(item, 'image_link');
      const availability = getVal(item, 'availability');

      // Apenas produtos em estoque
      if (title && imageUrl && availability !== 'out of stock') {
        let type: AccessoryType | null = null;
        const nameLower = title.toLowerCase();

        // Lógica de categorização baseada em palavras-chave no título
        if (nameLower.includes('anel') || nameLower.includes('aliança')) type = AccessoryType.Ring;
        else if (nameLower.includes('brinco') || nameLower.includes('argola') || nameLower.includes('ear')) type = AccessoryType.Earring;
        else if (nameLower.includes('colar') || nameLower.includes('gravata') || nameLower.includes('pingente')) type = AccessoryType.Necklace;
        else if (nameLower.includes('choker') || nameLower.includes('gargantilha')) type = AccessoryType.Choker;
        else if (nameLower.includes('pulseira') || nameLower.includes('bracelete')) type = AccessoryType.Bracelet;

        if (type) {
          products.push({ name: title, type: type, imageUrl: imageUrl });
        }
      }
    }

    if (products.length > 0) {
      return { 
        products, 
        isLive: true, 
        storeName: CURRENT_DOMAIN.split('.')[0].toUpperCase() 
      };
    }
    
    throw new Error("Nenhum produto compatível encontrado no feed.");

  } catch (error) {
    console.warn('Conexão Nuvemshop indisponível. Usando catálogo de segurança.', error);
    return { products: ACCESSORIES, isLive: false };
  }
};
