import React from 'react';

const NoteItem = ({ note }) => (
  <div className="flex flex-col items-center gap-1">
    {note.image_url ? (
      <img 
        src={note.image_url} 
        alt={note.name} 
        className="w-10 h-10 rounded-full object-cover border border-zinc-200"
      />
    ) : (
      <div className="w-10 h-10 rounded-full bg-zinc-100 flex items-center justify-center">
        <span className="text-xs text-zinc-500">{note.name.charAt(0)}</span>
      </div>
    )}
    <span className="text-[10px] uppercase tracking-wider text-zinc-600 text-center max-w-[60px]">
      {note.name}
    </span>
  </div>
);

const PyramidLevel = ({ title, notes, className = '' }) => (
  <div className={`flex flex-col items-center gap-3 ${className}`}>
    <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-400 font-medium">
      {title}
    </span>
    <div className="flex flex-wrap justify-center gap-4">
      {notes.map((note, index) => (
        <NoteItem key={index} note={note} />
      ))}
    </div>
  </div>
);

export const OlfactoryPyramid = ({ pyramid }) => {
  if (!pyramid) return null;

  return (
    <div className="flex flex-col items-center gap-8 py-8" data-testid="olfactory-pyramid">
      {/* Top Notes */}
      {pyramid.top_notes?.length > 0 && (
        <PyramidLevel title="Notas de Topo" notes={pyramid.top_notes} />
      )}
      
      {/* Connector Line */}
      <div className="w-px h-6 bg-zinc-200" />
      
      {/* Heart Notes */}
      {pyramid.heart_notes?.length > 0 && (
        <PyramidLevel title="Notas de Coração" notes={pyramid.heart_notes} />
      )}
      
      {/* Connector Line */}
      <div className="w-px h-6 bg-zinc-200" />
      
      {/* Base Notes */}
      {pyramid.base_notes?.length > 0 && (
        <PyramidLevel title="Notas de Fundo" notes={pyramid.base_notes} />
      )}
    </div>
  );
};

export default OlfactoryPyramid;
