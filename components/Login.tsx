
import React, { useState } from 'react';

interface LoginProps {
  onLogin: (success: boolean) => void;
}

const LOGO_SVG = `
<svg width="200" height="150" viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">
  <circle cx="150" cy="65" r="35" fill="none" stroke="#7da1b0" stroke-width="3"/>
  <text x="150" y="140" font-family="Times New Roman, serif" font-size="60" fill="#7da1b0" text-anchor="middle">du jour</text>
</svg>
`;

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Código simples para demonstração. Em produção, use um backend real.
    if (code === 'DUJOUR2024') {
      onLogin(true);
    } else {
      setError(true);
      setTimeout(() => setError(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[#fcfcfc] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-10 flex flex-col items-center border border-gray-100">
        <div dangerouslySetInnerHTML={{ __html: LOGO_SVG }} className="mb-8" />
        
        <div className="text-center mb-10">
            <h1 className="font-serif text-2xl text-gray-800 mb-2">Área Exclusiva</h1>
            <p className="text-gray-400 text-xs tracking-wider uppercase">Insira seu código de acesso</p>
        </div>

        <form onSubmit={handleSubmit} className="w-full space-y-6">
            <div className="relative">
                <input 
                    type="password"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Código de Acesso"
                    className={`w-full bg-gray-50 border-2 ${error ? 'border-red-400 animate-shake' : 'border-gray-100'} rounded-2xl px-6 py-4 text-center text-lg font-bold tracking-[0.5em] focus:outline-none focus:border-[#7da1b0] transition-all`}
                />
            </div>
            
            <button 
                type="submit"
                className="w-full py-5 bg-[#7da1b0] text-white rounded-2xl font-bold uppercase tracking-widest shadow-lg hover:shadow-[#7da1b0]/30 transition-all active:scale-95"
            >
                Entrar no Provador
            </button>
        </form>

        <p className="mt-8 text-[10px] text-gray-300 text-center uppercase tracking-widest leading-loose">
            Acesso restrito para clientes Du Jour.<br/>Solicite seu código via WhatsApp.
        </p>
      </div>
      
      <style>{`
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            25% { transform: translateX(-5px); }
            75% { transform: translateX(5px); }
        }
        .animate-shake { animation: shake 0.2s ease-in-out 0s 2; }
      `}</style>
    </div>
  );
};
