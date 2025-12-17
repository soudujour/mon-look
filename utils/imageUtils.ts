
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result.split(',')[1]);
      } else {
        reject(new Error('Failed to read file as Base64 string.'));
      }
    };
    reader.onerror = (error) => reject(error);
  });
};

export const urlToBase64 = async (url: string): Promise<string> => {
  const fetchWithProxy = async (targetUrl: string, useProxy: boolean) => {
    const finalUrl = useProxy 
      ? `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}` 
      : targetUrl;
      
    const response = await fetch(finalUrl);
    if (!response.ok) throw new Error(`Status ${response.status}`);
    return await response.blob();
  };

  try {
    // Tentativa 1: Direto (funciona se o servidor de imagem permitir CORS)
    let blob;
    try {
      blob = await fetchWithProxy(url, false);
    } catch (e) {
      console.warn("Fetch direto falhou (provavelmente CORS), tentando via proxy...", e);
      // Tentativa 2: Via Proxy
      blob = await fetchWithProxy(url, true);
    }

    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            if (typeof reader.result === 'string') {
                resolve(reader.result.split(',')[1]);
            } else {
                reject(new Error('Failed to convert blob to Base64 string.'));
            }
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
  } catch(error) {
    console.error("Erro fatal ao converter imagem para Base64:", error);
    // Retorna um pixel transparente em base64 para não quebrar a aplicação inteira
    return "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
  }
};
