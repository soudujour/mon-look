
import React, { useState, useCallback, useEffect } from 'react';
import { Accessory, AccessoryType } from './types';
import { fileToImageResult } from './utils/imageUtils';
import { tryOnAccessory } from './services/geminiService';
import { Header } from './components/Header';
import { ImageUploader } from './components/ImageUploader';
import { MainDisplay } from './components/MainDisplay';
import { AccessorySelector } from './components/AccessorySelector';
import { Login } from './components/Login';

const INITIAL_CREDITS = 100;
const COST_PER_SIMULATION = 10;

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('dujour_auth') === 'true';
  });
  const [credits, setCredits] = useState<number>(() => {
    const saved = localStorage.getItem('dujour_credits');
    return saved ? parseInt(saved, 10) : INITIAL_CREDITS;
  });

  const [userImage, setUserImage] = useState<string | null>(null);
  const [userImageData, setUserImageData] = useState<string | null>(null);
  const [userMimeType, setUserMimeType] = useState<string | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<AccessoryType>(AccessoryType.Ring);
  const [selectedAccessories, setSelectedAccessories] = useState<Accessory[]>([]);

  useEffect(() => {
    localStorage.setItem('dujour_credits', credits.toString());
  }, [credits]);

  const handleLogin = (success: boolean) => {
    if (success) {
      setIsAuthenticated(true);
      localStorage.setItem('dujour_auth', 'true');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('dujour_auth');
  };

  const handleImageUpload = useCallback(async (file: File) => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await fileToImageResult(file);
      setUserImage(URL.createObjectURL(file));
      setUserImageData(res.data);
      setUserMimeType(res.mimeType);
      setGeneratedImage(null);
      setSelectedAccessories([]);
    } catch (err) {
      setError('Falha ao carregar imagem.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleNewPhoto = () => {
    setUserImage(null);
    setUserImageData(null);
    setUserMimeType(null);
    setGeneratedImage(null);
    setSelectedAccessories([]);
    setError(null);
  };

  const handleToggleAccessory = (accessory: Accessory) => {
    setSelectedAccessories(prev => {
      const exists = prev.find(a => a.name === accessory.name);
      if (exists) return prev.filter(a => a.name !== accessory.name);
      if (prev.length >= 3) {
        setError("Máximo de 3 itens selecionados.");
        return prev;
      }
      return [...prev, accessory];
    });
  };

  const handleSimulateLook = async () => {
    if (credits < COST_PER_SIMULATION) {
      setError(`Seus créditos acabaram. Recarregue para continuar.`);
      return;
    }

    if (!userImageData) {
      setError('Envie uma foto primeiro.');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const newImageBase64 = await tryOnAccessory(userImageData, userMimeType!, selectedAccessories);
      setGeneratedImage(`data:image/png;base64,${newImageBase64}`);
      setCredits(prev => Math.max(0, prev - COST_PER_SIMULATION));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-[#fafafa] font-sans flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-6 md:py-8 flex flex-col gap-6 max-w-6xl">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Visualização da Imagem */}
            <div className="lg:col-span-7 xl:col-span-8 flex flex-col min-h-[50vh] lg:min-h-[75vh]">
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
                 <div className="mt-4 flex justify-between items-center px-2">
                    <button
                        onClick={handleNewPhoto}
                        disabled={isLoading}
                        className="text-[10px] font-bold text-gray-400 hover:text-[#7da1b0] uppercase tracking-widest transition-colors"
                    >
                        [ Trocar Foto ]
                    </button>
                    <button onClick={handleLogout} className="text-[10px] text-red-300 hover:text-red-500 uppercase tracking-widest font-bold transition-colors">Encerrar Sessão</button>
                </div>
              )}
            </div>

            {/* Painel de Controle */}
            <div className="lg:col-span-5 xl:col-span-4 flex flex-col">
               {userImage ? (
                 <AccessorySelector 
                    activeCategory={activeCategory}
                    onCategoryChange={setActiveCategory}
                    selectedAccessories={selectedAccessories}
                    onToggleAccessory={handleToggleAccessory}
                    onSimulate={handleSimulateLook}
                    onClearSelection={() => setSelectedAccessories([])}
                    isLoading={isLoading}
                    credits={credits}
                 />
               ) : (
                <div className="bg-white rounded-3xl border border-gray-100 h-full min-h-[300px] flex flex-col items-center justify-center p-10 text-center shadow-sm">
                    <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center mb-4">
                        <svg className="w-6 h-6 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                    </div>
                    <h3 className="font-serif text-lg text-gray-500">Provador Du Jour</h3>
                    <p className="text-[10px] text-gray-300 mt-2 uppercase tracking-widest">Saldo: {credits} créditos disponíveis</p>
                </div>
               )}
            </div>
        </div>

        {error && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-md bg-red-600 text-white px-6 py-4 rounded-2xl shadow-2xl flex justify-between items-center z-[60] animate-in fade-in slide-in-from-bottom-4">
                <span className="text-xs font-bold uppercase tracking-wider leading-relaxed">{error}</span>
                <button onClick={() => setError(null)} className="ml-4 text-2xl leading-none">&times;</button>
            </div>
        )}
      </main>
    </div>
  );
};

export default App;
