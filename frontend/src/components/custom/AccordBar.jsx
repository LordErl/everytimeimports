import React from 'react';

// Cores padrão para acordes (estilo Fragrantica)
const DEFAULT_ACCORD_COLORS = {
  "doce": "#EF4444",
  "especiado quente": "#DC2626",
  "baunilha": "#FEF9C3",
  "canela": "#EA580C",
  "floral branco": "#E0F2FE",
  "atalcado": "#F5F5DC",
  "cítrico": "#FDE047",
  "aromático": "#5EEAD4",
  "almiscarado": "#E9D5FF",
  "âmbar": "#D2691E",
  "amadeirado": "#A3E635",
  "fresco": "#67E8F9",
  "floral": "#F9A8D4",
  "oriental": "#FB923C",
  "gourmand": "#FCD34D",
  "oud": "#7C3AED",
  "rosado": "#FDA4AF",
  "aquático": "#38BDF8",
  "verde": "#22C55E",
  "terroso": "#A16207",
  "frutado": "#F97316",
  "couro": "#713F12",
  "incensado": "#9333EA",
  "neroli": "#FDE68A",
  "quente": "#EF4444",
};

const getTextColor = (bgColor) => {
  // Determine if text should be dark or light based on background
  if (!bgColor) return '#1f2937';
  const hex = bgColor.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#1f2937' : '#ffffff';
};

export const AccordBar = ({ name, percentage, color }) => {
  const bgColor = color || DEFAULT_ACCORD_COLORS[name.toLowerCase()] || '#E5E7EB';
  const textColor = getTextColor(bgColor);
  
  return (
    <div 
      className="flex items-center justify-center py-2 px-4 transition-all duration-300 hover:scale-[1.02]"
      style={{ 
        backgroundColor: bgColor,
        width: `${Math.max(percentage, 40)}%`,
        minWidth: '120px'
      }}
      data-testid="accord-bar"
    >
      <span 
        className="text-sm font-medium whitespace-nowrap"
        style={{ color: textColor }}
      >
        {name}
      </span>
    </div>
  );
};

export const AccordsList = ({ accords, title = "Principais Acordes" }) => {
  if (!accords || accords.length === 0) return null;

  // Sort by percentage descending
  const sortedAccords = [...accords].sort((a, b) => b.percentage - a.percentage);

  return (
    <div className="w-full" data-testid="accords-list">
      <h3 className="text-center text-sm uppercase tracking-[0.2em] text-zinc-600 font-medium mb-6">
        {title}
      </h3>
      <div className="flex flex-col items-center gap-1">
        {sortedAccords.map((accord, index) => (
          <AccordBar 
            key={index} 
            name={accord.name} 
            percentage={accord.percentage}
            color={accord.color}
          />
        ))}
      </div>
    </div>
  );
};

export default AccordBar;
