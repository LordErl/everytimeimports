import React from 'react';

export const AccordBar = ({ name, percentage }) => {
  return (
    <div className="flex items-center gap-4" data-testid="accord-bar">
      <span className="text-xs uppercase tracking-wider text-zinc-600 w-24 text-right">
        {name}
      </span>
      <div className="flex-1 h-1 bg-zinc-100 rounded-none overflow-hidden">
        <div 
          className="h-full bg-zinc-900 transition-all duration-500"
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className="text-xs text-zinc-400 w-8">{percentage}%</span>
    </div>
  );
};

export const AccordsList = ({ accords }) => {
  if (!accords || accords.length === 0) return null;

  return (
    <div className="space-y-3" data-testid="accords-list">
      <h3 className="text-xs uppercase tracking-[0.2em] text-zinc-400 font-medium mb-4">
        Principais Acordes
      </h3>
      {accords.map((accord, index) => (
        <AccordBar key={index} name={accord.name} percentage={accord.percentage} />
      ))}
    </div>
  );
};

export default AccordBar;
