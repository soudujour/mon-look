
import React, { useState, useCallback } from 'react';
import { Accessory, AccessoryType } from './types';
import { fileToImageResult } from './utils/imageUtils';
import { tryOnAccessory } from './services/geminiService';
import { Header } from './components/Header';
import { ImageUploader } from './components/ImageUploader';
import { MainDisplay } from './components/MainDisplay';
import { AccessorySelector } from './components/AccessorySelector';

const App: React.FC = () => {
  const [userImage, setUserImage] = useState<string | null>(null);
  const [userImageData, setUserImageData] = useState<string | null>(null);
  const [userMimeType, setUserMimeType] = useState<string | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<AccessoryType>(AccessoryType.Ring);
  
  const [selectedAccessories, setSelectedAccessories] = useState<Accessory[]>([]);

  const handleImageUpload = useCallback(async (file: File) => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await fileToImageResult(file);
      const dataUrl = URL.createObjectURL(file);
      setUserImage(dataUrl);
      setUserImageData(res.data);
      setUserMimeType(res.mimeType);
      setGeneratedImage(null);
      setSelectedAccessories([]);
    } catch (err) {
      setError('Falha ao carregar a imagem. Tente novamente.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);
  
  const handleToggleAccessory = useCallback((accessory: Accessory) => {
    setSelectedAccessories(prev => {
        const exists = prev.find(a => a.name === accessory.name);
        if (exists) {
            return prev.filter(a => a.name !== accessory.name);
        } else {
            if (prev.length >= 3) {
                setError("Selecione no máximo 3 itens para garantir o realismo.");
                return prev;
            }
            setError(null);
            return [...prev, accessory];
        }
    });
  }, []);

  const handleSimulateLook = async () => {
    if (!userImageData || !userMimeType) {
      setError('Por favor, envie uma foto primeiro.');
      return;
    }
    
    if (selectedAccessories.length === 0) {
        setError('Selecione pelo menos um acessório.');
        return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const newImageBase64 = await tryOnAccessory(userImageData, userMimeType, selectedAccessories);
      setGeneratedImage(`data:image/png;base64,${newImageBase64}`);
    } catch (err: any) {
      setError(err.message || 'Ocorreu um erro ao processar sua imagem.');
      console.error("App Error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearAll = () => {
    setSelectedAccessories([]);
    setGeneratedImage(null);
    setError(null);
  };
  
  const handleNewPhoto = () => {
    setUserImage(null);
    setUserImageData(null);
    setUserMimeType(null);
    setGeneratedImage(null);
    setError(null);
    setSelectedAccessories([]);
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto p-4 md:p-6 lg:p-8 flex flex-col">
        {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg shadow-sm flex justify-between items-start mb-6 text-sm" role="alert">
                <div className="flex items-start">
                    <svg className="w-4 h-4 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    <span className="flex-1">{error}</span>
                </div>
                <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600 ml-4">&times;</button>
            </div>
        )}
        
        <div className="flex-grow grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
            <div className="lg:col-span-8 flex flex-col h-[60vh] lg:h-[80vh]">
              {userImage ? (
                <MainDisplay 
                    originalImage={userImage} 
                    generatedImage={generatedImage} 
                    isLoading={isLoading} 
                />
              ) : (
                <ImageUploader onImageUpload={handleImageUpload} />
              )}
              
              {userImage && (
                 <div className="mt-4 flex justify-center">
                    <button
                        onClick={handleNewPhoto}
                        disabled={isLoading}
                        className="text-xs font-bold text-gray-400 hover:text-gray-600 uppercase tracking-widest transition-colors flex items-center gap-2"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path></svg>
                        Trocar Modelo
                    </button>
                </div>
              )}
            </div>

            <div className="lg:col-span-4 h-full flex flex-col min-h-[40vh]">
               {userImage ? (
                 <AccessorySelector 
                    activeCategory={activeCategory}
                    onCategoryChange={setActiveCategory}
                    selectedAccessories={selectedAccessories}
                    onToggleAccessory={handleToggleAccessory}
                    onSimulate={handleSimulateLook}
                    onClearSelection={handleClearAll}
                    isLoading={isLoading}
                 />
               ) : (
                <div className="bg-white rounded-lg border border-gray-100 h-full flex flex-col items-center justify-center p-8 text-center opacity-50">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                        <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path></svg>
                    </div>
                    <h3 className="font-serif text-lg text-gray-800 mb-2">Showroom Virtual</h3>
                    <p className="text-gray-400 text-xs leading-relaxed max-w-[200px]">
                        Faça o upload de uma foto ao lado para desbloquear o catálogo de joias exclusivas Du Jour.
                    </p>
                </div>
               )}
            </div>
        </div>
      </main>
    </div>
  );
};

export default App;
