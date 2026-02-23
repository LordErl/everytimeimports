import React from 'react';

const NoteItem = ({ note, index }) => (
  <div 
    className="flex flex-col items-center gap-2 group"
    style={{ animationDelay: `${index * 100}ms` }}
  >
    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-zinc-100 to-zinc-200 flex items-center justify-center border-2 border-zinc-200 group-hover:border-[#d4af37] transition-all duration-300 group-hover:scale-110">
      {note.image_url ? (
        <img 
          src={note.image_url} 
          alt={note.name} 
          className="w-12 h-12 rounded-full object-cover"
        />
      ) : (
        <span className="text-lg font-serif text-zinc-600 group-hover:text-[#d4af37] transition-colors">
          {note.name.charAt(0).toUpperCase()}
        </span>
      )}
    </div>
    <span className="text-xs uppercase tracking-wider text-zinc-600 text-center max-w-[80px] group-hover:text-zinc-900 transition-colors">
      {note.name}
    </span>
  </div>
);

const PyramidLevel = ({ title, subtitle, notes, className = '', lineColor = 'bg-zinc-300' }) => (
  <div className={`flex flex-col items-center gap-4 ${className}`}>
    <div className="text-center">
      <span className="text-xs uppercase tracking-[0.25em] text-[#d4af37] font-medium block mb-1">
        {title}
      </span>
      {subtitle && (
        <span className="text-[10px] text-zinc-400">{subtitle}</span>
      )}
    </div>
    <div className="flex flex-wrap justify-center gap-6">
      {notes.map((note, index) => (
        <NoteItem key={index} note={note} index={index} />
      ))}
    </div>
  </div>
);

const Connector = () => (
  <div className="flex flex-col items-center gap-1 py-2">
    <div className="w-px h-4 bg-gradient-to-b from-zinc-300 to-zinc-200" />
    <div className="w-1.5 h-1.5 rounded-full bg-[#d4af37]" />
    <div className="w-px h-4 bg-gradient-to-b from-zinc-200 to-zinc-300" />
  </div>
);

export const OlfactoryPyramid = ({ pyramid }) => {
  if (!pyramid) return null;

  const hasTopNotes = pyramid.top_notes?.length > 0;
  const hasHeartNotes = pyramid.heart_notes?.length > 0;
  const hasBaseNotes = pyramid.base_notes?.length > 0;

  if (!hasTopNotes && !hasHeartNotes && !hasBaseNotes) return null;

  return (
    <div className="py-8" data-testid="olfactory-pyramid">
      {/* Title */}
      <div className="text-center mb-10">
        <h3 className="font-serif text-2xl text-zinc-900 mb-2">Pirâmide Olfativa</h3>
        <p className="text-xs text-zinc-400 max-w-md mx-auto">
          A evolução da fragrância ao longo do tempo, das notas mais voláteis às mais persistentes.
        </p>
      </div>

      <div className="flex flex-col items-center gap-2 max-w-2xl mx-auto">
        {/* Top Notes */}
        {hasTopNotes && (
          <div className="w-full bg-gradient-to-b from-zinc-50 to-white p-6 rounded-none">
            <PyramidLevel 
              title="Notas de Topo" 
              subtitle="Primeira impressão (0-30 min)"
              notes={pyramid.top_notes} 
            />
          </div>
        )}
        
        {hasTopNotes && hasHeartNotes && <Connector />}
        
        {/* Heart Notes */}
        {hasHeartNotes && (
          <div className="w-full bg-white p-6 border border-zinc-100 rounded-none">
            <PyramidLevel 
              title="Notas de Coração" 
              subtitle="Corpo da fragrância (30 min - 3h)"
              notes={pyramid.heart_notes} 
            />
          </div>
        )}
        
        {hasHeartNotes && hasBaseNotes && <Connector />}
        
        {/* Base Notes */}
        {hasBaseNotes && (
          <div className="w-full bg-gradient-to-t from-zinc-50 to-white p-6 rounded-none">
            <PyramidLevel 
              title="Notas de Fundo" 
              subtitle="Secagem e fixação (3h+)"
              notes={pyramid.base_notes} 
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default OlfactoryPyramid;
