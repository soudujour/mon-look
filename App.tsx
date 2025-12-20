
import React, { useState, useCallback, useEffect } from 'react';
import { Accessory, AccessoryType } from './types';
import { fileToImageResult } from './utils/imageUtils';
import { tryOnAccessory } from './services/geminiService';
import { Header } from './components/Header';
import { ImageUploader } from './components/ImageUploader';
import { MainDisplay } from './components/MainDisplay';
import { AccessorySelector } from './components/AccessorySelector';
import { Login } from './components/Login';

// Domínios autorizados (onde o app entra direto no login de usuários)
const AUTHORIZED_DOMAINS = ['soudujour.com.br', 'localhost'];

const LOGO_SVG = `
<svg width="100" height="100" viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">
  <circle cx="150" cy="65" r="35" fill="none" stroke="#7da1b0" stroke-width="3"/>
  <text x="150" y="140" font-family="Times New Roman, serif" font-size="60" fill="#7da1b0" text-anchor="middle">du jour</text>
</svg>
`;

const App: React.FC = () => {
  // 1. Estado de desbloqueio para domínios não oficiais (Senha Mestre)
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    const hostname = window.location.hostname;
    const isOfficial = AUTHORIZED_DOMAINS.some(domain => hostname.includes(domain));
    return isOfficial || localStorage.getItem('dujour_master_key') === 'true';
  });

  const [masterPassword, setMasterPassword] = useState('');
  const [masterError, setMasterError] = useState(false);

  // 2. Estado de autenticação do usuário final (Código de Acesso do Login.tsx)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('dujour_auth') === 'true';
  });

  const [userImage, setUserImage] = useState<string | null>(null);
  const [userImageData, setUserImageData] = useState<string | null>(null);
  const [userMimeType, setUserMimeType] = useState<string | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<AccessoryType>(AccessoryType.Ring);
  const [selectedAccessories, setSelectedAccessories] = useState<Accessory[]>([]);

  const handleMasterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Senha solicitada pelo usuário para permitir uso fora do domínio oficial
    if (masterPassword === '1234') {
      setIsUnlocked(true);
      localStorage.setItem('dujour_master_key', 'true');
    } else {
      setMasterError(true);
      setTimeout(() => setMasterError(false), 2000);
    }
  };

  const handleLogin = (success: boolean) => {
    if (success) {
      setIsAuthenticated(true);
      localStorage.setItem('dujour_auth', 'true');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('dujour_auth');
    localStorage.removeItem('dujour_master_key');
    // Força re-validar domínio se não for oficial
    const hostname = window.location.hostname;
    if (!AUTHORIZED_DOMAINS.some(domain => hostname.includes(domain))) {
        setIsUnlocked(false);
    }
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
    if (!userImageData) {
      setError('Envie uma foto primeiro.');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const newImageBase64 = await tryOnAccessory(userImageData, userMimeType!, selectedAccessories);
      setGeneratedImage(`data:image/png;base64,${newImageBase64}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // CAMADA 1: Proteção de Domínio
  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-[#fafafa] flex items-center justify-center p-6">
        <div className="max-w-sm w-full bg-white rounded-[2.5rem] shadow-2xl p-10 border border-gray-100 animate-in fade-in zoom-in duration-500">
          <div dangerouslySetInnerHTML={{ __html: LOGO_SVG }} className="mb-6 flex justify-center" />
          <h1 className="text-center font-serif text-xl text-gray-800 mb-2">Ambiente Privado</h1>
          <p className="text-center text-[10px] text-gray-400 uppercase tracking-widest mb-8 text-balance">Identificamos um acesso externo. Por favor, valide sua licença.</p>
          
          <form onSubmit={handleMasterSubmit} className="space-y-4">
            <input 
              type="password"
              value={masterPassword}
              onChange={(e) => setMasterPassword(e.target.value)}
              placeholder="Digite a Senha"
              className={`w-full bg-gray-50 border-2 ${masterError ? 'border-red-400' : 'border-gray-100'} rounded-2xl px-6 py-4 text-center text-lg font-bold tracking-[0.5em] focus:outline-none focus:border-[#7da1b0] transition-all`}
            />
            <button 
              type="submit"
              className="w-full py-4 bg-gray-900 text-white rounded-2xl font-bold uppercase tracking-widest text-[10px] shadow-lg hover:bg-black transition-all active:scale-95"
            >
              Liberar Provador
            </button>
          </form>
          <p className="mt-8 text-[8px] text-gray-300 text-center uppercase tracking-[0.2em] leading-relaxed px-4">
            Uso exclusivo Du Jour Acessórios.
          </p>
        </div>
      </div>
    );
  }

  // CAMADA 2: Login do Usuário Final
  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-[#fafafa] font-sans flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-6 md:py-8 flex flex-col gap-6 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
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
                 />
               ) : (
                <div className="bg-white rounded-3xl border border-gray-100 h-full min-h-[300px] flex flex-col items-center justify-center p-10 text-center shadow-sm">
                    <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center mb-4">
                        <svg className="w-6 h-6 text-[#7da1b0]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    </div>
                    <h3 className="font-serif text-lg text-gray-500">Provador Nuvemshop</h3>
                    <p className="text-[10px] text-gray-300 mt-2 uppercase tracking-widest">Sincronizado em tempo real com sua vitrine</p>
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
