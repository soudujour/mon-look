
import React, { useState, useRef, useEffect } from 'react';

interface MainDisplayProps {
  originalImage: string;
  generatedImage: string | null;
  isLoading: boolean;
}

const LoadingSpinner: React.FC = () => (
    <div className="flex flex-col items-center justify-center z-50">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-[#7da1b0] mb-4"></div>
        <div className="text-white font-serif text-xl tracking-widest animate-pulse">PROCESSANDO</div>
        <div className="text-white/70 text-xs mt-2 font-sans uppercase tracking-wider">Aplicando Física & Luz</div>
    </div>
);

export const MainDisplay: React.FC<MainDisplayProps> = ({ originalImage, generatedImage, isLoading }) => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  const handleMouseDown = () => { isDragging.current = true; };
  const handleMouseUp = () => { isDragging.current = false; };
  
  const handleMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDragging.current || !containerRef.current || !generatedImage) return;

    const rect = containerRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percentage = (x / rect.width) * 100;
    
    setSliderPosition(percentage);
  };

  // Reset slider quando nova imagem é gerada
  useEffect(() => {
    if (generatedImage) setSliderPosition(50);
  }, [generatedImage]);

  return (
    <div 
        className="relative w-full h-full bg-gray-900 rounded-lg overflow-hidden shadow-2xl select-none group"
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onTouchMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchEnd={handleMouseUp}
        onMouseLeave={handleMouseUp}
    >
      {/* Container de Imagens */}
      <div className="relative w-full h-full flex items-center justify-center bg-gray-100">
        
        {/* Camada 1: Imagem Original (Fundo/Direita) */}
        <img 
            src={originalImage} 
            alt="Original" 
            className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
        />

        {/* Camada 2: Imagem Gerada (Topo/Esquerda - Recortada pelo Slider) */}
        {generatedImage && !isLoading && (
            <div 
                className="absolute inset-0 w-full h-full overflow-hidden"
                style={{ clipPath: `polygon(0 0, ${sliderPosition}% 0, ${sliderPosition}% 100%, 0 100%)` }}
            >
                <img 
                    src={generatedImage} 
                    alt="Generated" 
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none" 
                    // Importante: width/height full aqui garante alinhamento perfeito
                />
            </div>
        )}

        {/* Loading Overlay */}
        {isLoading && (
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center">
                <LoadingSpinner />
            </div>
        )}

        {/* Slider Handle (Apenas se tiver imagem gerada e não estiver carregando) */}
        {generatedImage && !isLoading && (
            <div 
                className="absolute inset-y-0 w-1 bg-white cursor-ew-resize z-20 shadow-[0_0_10px_rgba(0,0,0,0.5)]"
                style={{ left: `${sliderPosition}%` }}
                onMouseDown={handleMouseDown}
                onTouchStart={handleMouseDown}
            >
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center transform hover:scale-110 transition-transform">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7da1b0" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M15 18l-6-6 6-6"/>
                    </svg>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7da1b0" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 18l6-6-6-6"/>
                    </svg>
                </div>
                {/* Labels Flutuantes */}
                <div className="absolute bottom-4 right-4 bg-black/50 text-white text-[10px] px-2 py-1 rounded backdrop-blur font-bold tracking-widest pointer-events-none">
                    ORIGINAL
                </div>
                 <div className="absolute bottom-4 left-4 bg-[#7da1b0]/80 text-white text-[10px] px-2 py-1 rounded backdrop-blur font-bold tracking-widest pointer-events-none">
                    COM ACESSÓRIOS
                </div>
            </div>
        )}
      </div>
    </div>
  );
};
