
export interface ImageResult {
  data: string;
  mimeType: string;
}

export const fileToImageResult = (file: File): Promise<ImageResult> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        try {
          // Redimensionar para evitar erro 400 por imagem muito grande
          const resized = await resizeImage(reader.result, 2048);
          resolve({
            data: resized.split(',')[1],
            mimeType: file.type || 'image/jpeg'
          });
        } catch (e) {
          reject(e);
        }
      } else {
        reject(new Error('Falha ao ler arquivo.'));
      }
    };
    reader.onerror = (error) => reject(error);
  });
};

const resizeImage = (base64Str: string, maxWidth: number): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);
      // Exportar como JPEG para melhor compressão e compatibilidade
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
  });
};

export const urlToImageResult = async (url: string): Promise<ImageResult> => {
  const fetchWithProxy = async (targetUrl: string, useProxy: boolean) => {
    const finalUrl = useProxy 
      ? `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}` 
      : targetUrl;
      
    const response = await fetch(finalUrl);
    if (!response.ok) throw new Error(`Status ${response.status}`);
    const blob = await response.blob();
    return blob;
  };

  try {
    let blob;
    try {
      blob = await fetchWithProxy(url, false);
    } catch (e) {
      blob = await fetchWithProxy(url, true);
    }

    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            if (typeof reader.result === 'string') {
                resolve({
                  data: reader.result.split(',')[1],
                  mimeType: blob.type || 'image/jpeg'
                });
            } else {
                reject(new Error('Falha ao converter blob.'));
            }
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
  } catch(error) {
    console.error("Erro ao converter imagem de acessório:", error);
    // Fallback para pixel transparente
    return {
      data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
      mimeType: "image/png"
    };
  }
};
