
import React, { useEffect, useState } from 'react';
import { Accessory, AccessoryType } from '../types';
import { getProducts } from '../services/productService';

interface AccessorySelectorProps {
  activeCategory: AccessoryType;
  onCategoryChange: (category: AccessoryType) => void;
  selectedAccessories: Accessory[];
  onToggleAccessory: (accessory: Accessory) => void;
  onSimulate: () => void;
  onClearSelection: () => void;
  isLoading: boolean;
}

const BRAND_COLOR = "text-[#7da1b0]";
const BRAND_BG = "bg-[#7da1b0]";

const AccessoryCard: React.FC<{ 
    accessory: Accessory; 
    isSelected: boolean; 
    onToggle: () => void; 
}> = ({ accessory, isSelected, onToggle }) => (
    <div 
        className={`
            group relative flex flex-col bg-white rounded-xl transition-all duration-300 overflow-hidden cursor-pointer h-full
            ${isSelected ? `ring-2 ring-[#7da1b0] shadow-lg` : 'border border-gray-100 hover:shadow-md'}
        `}
        onClick={onToggle}
    >
        <div className="relative aspect-square w-full bg-white overflow-hidden p-3">
            <img 
                src={accessory.imageUrl} 
                alt={accessory.name} 
                className="w-full h-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform"
                loading="lazy"
            />
            {isSelected && (
                <div className={`absolute top-2 right-2 ${BRAND_BG} rounded-full p-1 shadow-sm`}>
                    <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7"></path></svg>
                </div>
            )}
        </div>
        <div className="p-3 flex flex-col flex-grow border-t border-gray-50">
            <h4 className="text-[9px] font-bold leading-tight text-gray-600 line-clamp-2 uppercase tracking-tighter">
                {accessory.name}
            </h4>
        </div>
    </div>
  );

export const AccessorySelector: React.FC<AccessorySelectorProps> = ({ 
    activeCategory, 
    onCategoryChange, 
    selectedAccessories,
    onToggleAccessory,
    onSimulate,
    onClearSelection,
    isLoading
}) => {
  const [accessories, setAccessories] = useState<Accessory[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    getProducts().then(res => {
        setAccessories(res.products);
        setIsLive(res.isLive);
        setLoadingProducts(false);
    });
  }, []);

  const filtered = accessories.filter(acc => acc.type === activeCategory);
  const selectionCount = selectedAccessories.length;

  return (
    <div className="bg-white rounded-2xl shadow-xl flex flex-col h-full border border-gray-100 overflow-hidden relative">
        <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-white">
            <div className="flex flex-col">
                <div className="flex items-center gap-2">
                   <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Vitrine</span>
                   {isLive && (
                       <span className="bg-green-100 text-green-600 text-[8px] px-1.5 py-0.5 rounded font-bold uppercase tracking-tighter animate-pulse">Live</span>
                   )}
                </div>
                <span className={`text-xl font-serif ${BRAND_COLOR} font-bold`}>Du Jour</span>
            </div>
            {selectionCount > 0 && (
                <button onClick={onClearSelection} className="text-[10px] text-red-400 font-bold uppercase hover:underline">Limpar</button>
            )}
        </div>
        
        <div className="flex px-4 py-3 overflow-x-auto no-scrollbar gap-4 bg-white sticky top-0 z-10">
            {Object.values(AccessoryType).map((cat) => (
                <button
                    key={cat}
                    onClick={() => onCategoryChange(cat)}
                    className={`text-[10px] font-bold uppercase tracking-widest min-w-max pb-1 border-b-2 transition-all ${activeCategory === cat ? 'border-[#7da1b0] text-gray-800' : 'border-transparent text-gray-400'}`}
                >
                    {cat}
                </button>
            ))}
        </div>

        <div className="flex-grow overflow-y-auto p-4 bg-gray-50/50 custom-scrollbar pb-40">
            <div className="grid grid-cols-2 gap-4">
                {loadingProducts ? (
                    <div className="col-span-2 text-center py-10 text-gray-300 text-xs uppercase tracking-widest animate-pulse">Sincronizando com Loja...</div>
                ) : (
                    filtered.map((acc, i) => (
                        <AccessoryCard 
                            key={i} 
                            accessory={acc} 
                            isSelected={selectedAccessories.some(a => a.name === acc.name)}
                            onToggle={() => onToggleAccessory(acc)}
                        />
                    ))
                )}
            </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-5 bg-white/90 backdrop-blur-md border-t border-gray-100 space-y-3">
            <button
              onClick={onSimulate}
              disabled={isLoading || selectionCount === 0}
              className={`w-full py-4 rounded-xl text-white font-bold text-xs uppercase tracking-[0.2em] transition-all shadow-lg ${isLoading || selectionCount === 0 ? 'bg-gray-200 shadow-none' : 'bg-gray-900 hover:bg-black active:scale-[0.98]'}`}
            >
              {isLoading ? 'Aguarde...' : `Ver no Corpo (${selectionCount})`}
            </button>
            <p className="text-[8px] text-center text-gray-400 uppercase tracking-widest">Imagens geradas por Inteligência Artificial</p>
        </div>
    </div>
  );
};
