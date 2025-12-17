
import { Accessory, AccessoryType } from '../types';
import { ACCESSORIES } from '../constants';

export interface ProductResult {
    products: Accessory[];
    isLive: boolean;
}

export const getProducts = async (): Promise<ProductResult> => {
  // Configuração de Timeout para não deixar o usuário esperando se a API falhar
  const TIMEOUT_MS = 4000; 

  try {
    const DOMAIN = 'soudujour.com.br';
    const FEED_URL = `https://www.${DOMAIN}/xml-google-shopping`;
    const isRunningOnOfficialSite = window.location.hostname.includes(DOMAIN);

    // Se não estiver no site oficial, usa Proxy.
    // Nota: Proxies públicos como allorigins as vezes falham ou bloqueiam.
    const finalUrl = isRunningOnOfficialSite
        ? `${FEED_URL}?t=${Date.now()}`
        : `https://api.allorigins.win/raw?url=${encodeURIComponent(FEED_URL)}`;

    console.log(`Iniciando busca de produtos... (Oficial: ${isRunningOnOfficialSite})`);

    // Fetch com Controller de Abortar (Timeout)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    const response = await fetch(finalUrl, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Falha HTTP: ${response.status}`);
    }

    const xmlText = await response.text();
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlText, "text/xml");
    
    // Verifica erro de parsing (comum se o proxy retornar JSON de erro ao invés de XML)
    if (xmlDoc.getElementsByTagName("parsererror").length > 0) {
        throw new Error("O proxy retornou um conteúdo que não é XML válido.");
    }

    const items = xmlDoc.getElementsByTagName("item");
    
    if (items.length === 0) {
        throw new Error("XML recebido mas nenhum item encontrado.");
    }

    const products: Accessory[] = [];

    const getTagValue = (parent: Element, tagName: string): string | null => {
        let els = parent.getElementsByTagName(tagName);
        if (els.length > 0 && els[0].textContent) return els[0].textContent;
        els = parent.getElementsByTagName("g:" + tagName);
        if (els.length > 0 && els[0].textContent) return els[0].textContent;
        for (let i = 0; i < parent.children.length; i++) {
            const child = parent.children[i];
            if (child.tagName.endsWith(tagName) || child.nodeName.endsWith(tagName)) {
                return child.textContent;
            }
        }
        return null;
    };

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const title = getTagValue(item, 'title');
      const imageUrl = getTagValue(item, 'image_link');

      if (title && imageUrl) {
        let type: AccessoryType | null = null;
        const nameLower = title.toLowerCase();

        if (nameLower.includes('anel') || nameLower.includes('aliança')) type = AccessoryType.Ring;
        else if (nameLower.includes('brinco') || nameLower.includes('argola') || nameLower.includes('ear')) type = AccessoryType.Earring;
        else if (nameLower.includes('colar') || nameLower.includes('gravata') || nameLower.includes('escapulário') || nameLower.includes('pingente')) type = AccessoryType.Necklace;
        else if (nameLower.includes('choker') || nameLower.includes('gargantilha')) type = AccessoryType.Choker;
        else if (nameLower.includes('pulseira') || nameLower.includes('bracelete') || nameLower.includes('tornozeleira')) type = AccessoryType.Bracelet;

        if (type) {
          products.push({ name: title, type: type, imageUrl: imageUrl });
        }
      }
    }

    if (products.length > 0) {
      return { products: products, isLive: true };
    }
    
    throw new Error("Processamento do XML não gerou produtos válidos.");

  } catch (error) {
    console.warn('Usando catálogo Offline devido a erro de conexão:', error);
    // Retorna silenciosamente os produtos estáticos para a UI não quebrar
    return { products: ACCESSORIES, isLive: false };
  }
};
