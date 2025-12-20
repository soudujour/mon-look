
import React from 'react';

// Embedded SVG logo optimized for space.
const logoSvg = `
<svg width="200" height="100" viewBox="0 0 300 150" xmlns="http://www.w3.org/2000/svg">
  <circle cx="150" cy="45" r="25" fill="none" stroke="#7da1b0" stroke-width="2"/>
  <text x="150" y="100" font-family="Times New Roman, serif" font-size="50" fill="#7da1b0" text-anchor="middle">du jour</text>
  <text x="150" y="125" font-family="Arial, sans-serif" font-size="10" fill="#7da1b0" text-anchor="middle" letter-spacing="2">O BRILHO S&#218;TIL DE CADA DIA</text>
</svg>
`.trim();

const logoSrc = `data:image/svg+xml;base64,${btoa(logoSvg)}`;

export const Header: React.FC = () => {
  return (
    <header className="bg-white border-b border-gray-100 relative z-10">
      <div className="container mx-auto px-4 py-2 flex justify-center items-center">
         <img src={logoSrc} alt="DuJour Logo" className="h-20 md:h-24 object-contain" />
      </div>
    </header>
  );
};
