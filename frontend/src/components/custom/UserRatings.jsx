import React, { useState } from 'react';
import { Heart, Smile, Meh, Frown, AlertCircle, Snowflake, Flower2, Sun, Leaf, CloudSun, Moon } from 'lucide-react';

const formatNumber = (num) => {
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'k';
  }
  return num.toString();
};

const RatingButton = ({ icon: Icon, label, count, color, isActive, onClick, hoverColor }) => (
  <button
    onClick={onClick}
    className={`flex flex-col items-center gap-1 transition-all duration-200 hover:scale-110 cursor-pointer relative z-10 ${
      isActive ? 'opacity-100' : 'opacity-70 hover:opacity-100'
    }`}
    data-testid={`rating-btn-${label.toLowerCase().replace(' ', '-')}`}
  >
    <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-colors ${
      isActive ? 'border-current' : 'border-zinc-300'
    }`}>
      <Icon className={`w-6 h-6 ${isActive ? color : 'text-zinc-400'}`} />
    </div>
    <span className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</span>
    <div className="w-full h-1 rounded-full bg-zinc-100 overflow-hidden mt-1">
      <div 
        className={`h-full transition-all duration-500 ${color.replace('text-', 'bg-')}`}
        style={{ width: `${Math.min((count / 100) * 100, 100)}%` }}
      />
    </div>
    <span className={`text-xs font-medium ${color}`}>{formatNumber(count)}</span>
  </button>
);

const WhenToUseButton = ({ icon: Icon, label, count, isActive, onClick, bgColor }) => (
  <button
    onClick={onClick}
    className={`flex flex-col items-center gap-1 transition-all duration-200 hover:scale-110 ${
      isActive ? 'opacity-100' : 'opacity-70 hover:opacity-100'
    }`}
  >
    <div className={`w-10 h-10 rounded-full flex items-center justify-center bg-zinc-100 transition-colors ${
      isActive ? bgColor : ''
    }`}>
      <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-zinc-400'}`} />
    </div>
    <span className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</span>
    <div 
      className={`w-8 h-1 rounded-full transition-all duration-500 ${bgColor}`}
      style={{ opacity: isActive ? 1 : 0.3 }}
    />
    <span className={`text-xs font-medium ${isActive ? 'text-zinc-700' : 'text-zinc-400'}`}>
      {formatNumber(count)}
    </span>
  </button>
);

export const UserRatings = ({ ratings, onVote, userVote = null }) => {
  const [selectedRating, setSelectedRating] = useState(userVote?.rating_type || null);
  const [selectedWhen, setSelectedWhen] = useState(userVote?.when_to_use || []);
  const [hasVoted, setHasVoted] = useState(!!userVote);

  const handleRatingClick = (type) => {
    if (hasVoted) return;
    setSelectedRating(type);
  };

  const handleWhenClick = (when) => {
    if (hasVoted) return;
    setSelectedWhen(prev => 
      prev.includes(when) 
        ? prev.filter(w => w !== when)
        : [...prev, when]
    );
  };

  const handleSubmitVote = async () => {
    if (!selectedRating) return;
    
    await onVote({
      rating_type: selectedRating,
      when_to_use: selectedWhen.length > 0 ? selectedWhen : null
    });
    setHasVoted(true);
  };

  const userRatings = ratings?.user_ratings || { love: 0, like: 0, ok: 0, dislike: 0, hate: 0 };
  const whenToUse = ratings?.when_to_use || { winter: 0, spring: 0, summer: 0, autumn: 0, day: 0, night: 0 };
  const totalVotes = ratings?.total_votes || 0;
  const avgScore = ratings?.average_score || 0;

  return (
    <div className="space-y-8" data-testid="user-ratings">
      {/* Title */}
      <div className="text-center">
        <h3 className="text-xs uppercase tracking-[0.3em] text-zinc-400 mb-2">
          Avaliações dos Usuários
        </h3>
        <p className="text-sm text-zinc-500">
          Avaliação do perfume <span className="text-[#d4af37] font-semibold">{avgScore.toFixed(2)}</span> de 5 com{' '}
          <span className="font-medium">{formatNumber(totalVotes)}</span> votos
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Ratings Section */}
        <div className="bg-white p-6 rounded-none border border-zinc-100">
          <div className="flex items-center gap-2 mb-6">
            <Heart className="w-4 h-4 text-red-500" />
            <h4 className="text-xs uppercase tracking-[0.2em] text-zinc-600">Avaliação</h4>
          </div>
          
          <div className="flex justify-between items-end">
            <RatingButton
              icon={Heart}
              label="Amo"
              count={userRatings.love}
              color="text-red-500"
              isActive={selectedRating === 'love'}
              onClick={() => handleRatingClick('love')}
            />
            <RatingButton
              icon={Smile}
              label="Gosto"
              count={userRatings.like}
              color="text-pink-400"
              isActive={selectedRating === 'like'}
              onClick={() => handleRatingClick('like')}
            />
            <RatingButton
              icon={Meh}
              label="OK"
              count={userRatings.ok}
              color="text-zinc-400"
              isActive={selectedRating === 'ok'}
              onClick={() => handleRatingClick('ok')}
            />
            <RatingButton
              icon={Frown}
              label="Não Gosto"
              count={userRatings.dislike}
              color="text-zinc-500"
              isActive={selectedRating === 'dislike'}
              onClick={() => handleRatingClick('dislike')}
            />
            <RatingButton
              icon={AlertCircle}
              label="Odeio"
              count={userRatings.hate}
              color="text-zinc-600"
              isActive={selectedRating === 'hate'}
              onClick={() => handleRatingClick('hate')}
            />
          </div>
        </div>

        {/* When to Use Section */}
        <div className="bg-white p-6 rounded-none border border-zinc-100">
          <div className="flex items-center gap-2 mb-6">
            <Sun className="w-4 h-4 text-yellow-500" />
            <h4 className="text-xs uppercase tracking-[0.2em] text-zinc-600">Quando Usar</h4>
          </div>
          
          <div className="flex justify-between items-end">
            <WhenToUseButton
              icon={Snowflake}
              label="Inverno"
              count={whenToUse.winter}
              bgColor="bg-blue-500"
              isActive={selectedWhen.includes('winter')}
              onClick={() => handleWhenClick('winter')}
            />
            <WhenToUseButton
              icon={Flower2}
              label="Primavera"
              count={whenToUse.spring}
              bgColor="bg-green-500"
              isActive={selectedWhen.includes('spring')}
              onClick={() => handleWhenClick('spring')}
            />
            <WhenToUseButton
              icon={Sun}
              label="Verão"
              count={whenToUse.summer}
              bgColor="bg-yellow-500"
              isActive={selectedWhen.includes('summer')}
              onClick={() => handleWhenClick('summer')}
            />
            <WhenToUseButton
              icon={Leaf}
              label="Outono"
              count={whenToUse.autumn}
              bgColor="bg-orange-500"
              isActive={selectedWhen.includes('autumn')}
              onClick={() => handleWhenClick('autumn')}
            />
            <WhenToUseButton
              icon={CloudSun}
              label="Dia"
              count={whenToUse.day}
              bgColor="bg-amber-500"
              isActive={selectedWhen.includes('day')}
              onClick={() => handleWhenClick('day')}
            />
            <WhenToUseButton
              icon={Moon}
              label="Noite"
              count={whenToUse.night}
              bgColor="bg-indigo-500"
              isActive={selectedWhen.includes('night')}
              onClick={() => handleWhenClick('night')}
            />
          </div>
        </div>
      </div>

      {/* Vote Button */}
      {!hasVoted && selectedRating && (
        <div className="text-center">
          <button
            onClick={handleSubmitVote}
            className="bg-zinc-900 text-white px-8 py-3 text-xs uppercase tracking-wider hover:bg-zinc-800 transition-colors"
            data-testid="submit-vote"
          >
            Enviar Avaliação
          </button>
        </div>
      )}

      {hasVoted && (
        <p className="text-center text-sm text-[#d4af37]">
          Obrigado pela sua avaliação!
        </p>
      )}
    </div>
  );
};

export default UserRatings;
