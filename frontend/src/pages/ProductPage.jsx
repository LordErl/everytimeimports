import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { perfumeApi, leadApi } from '../lib/api';
import { useApp } from '../context/AppContext';
import { getRandomQuote } from '../lib/quotes';
import { OlfactoryPyramid } from '../components/custom/OlfactoryPyramid';
import { AccordsList } from '../components/custom/AccordBar';
import { UserRatings } from '../components/custom/UserRatings';
import { Button } from '../components/ui/button';
import { ShoppingBag, ChevronLeft, ChevronRight, MessageCircle, Star } from 'lucide-react';

const LOGO_URL = "https://customer-assets.emergentagent.com/job_luxury-fragrances-6/artifacts/a5jto6eo_ICONE.webp";

export const ProductPage = () => {
  const { id } = useParams();
  const { addToCart, lead, settings } = useApp();
  const [perfume, setPerfume] = useState(null);
  const [ratings, setRatings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quote] = useState(() => getRandomQuote(true));

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [perfumeRes, ratingsRes] = await Promise.all([
          perfumeApi.getById(id),
          perfumeApi.getRatings(id)
        ]);
        setPerfume(perfumeRes.data);
        setRatings(ratingsRes.data);
        
        // Track product view
        if (lead?.id) {
          await leadApi.trackView(lead.id, id);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchData();
    }
  }, [id, lead?.id]);

  const handleVote = async (vote) => {
    try {
      await perfumeApi.vote(id, vote);
      // Refresh ratings
      const ratingsRes = await perfumeApi.getRatings(id);
      setRatings(ratingsRes.data);
    } catch (error) {
      console.error('Error voting:', error);
    }
  };

  if (loading) {
    return (
      <main className="pt-20 md:pt-24 min-h-screen bg-zinc-50">
        <div className="max-w-[1600px] mx-auto px-6 md:px-12 py-12">
          <div className="grid md:grid-cols-2 gap-12 animate-pulse">
            <div className="aspect-square bg-zinc-200" />
            <div className="space-y-4">
              <div className="h-4 bg-zinc-200 w-1/4" />
              <div className="h-8 bg-zinc-200 w-3/4" />
              <div className="h-6 bg-zinc-200 w-1/3" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!perfume) {
    return (
      <main className="pt-20 md:pt-24 min-h-screen flex items-center justify-center bg-zinc-50">
        <div className="text-center">
          <h1 className="font-serif text-2xl mb-4">Produto não encontrado</h1>
          <Button asChild variant="outline" className="rounded-none">
            <Link to="/catalogo">Voltar ao Catálogo</Link>
          </Button>
        </div>
      </main>
    );
  }

  const hasDiscount = perfume.original_price && perfume.original_price > perfume.price;
  const discountPercent = hasDiscount 
    ? Math.round((1 - perfume.price / perfume.original_price) * 100) 
    : 0;

  const images = perfume.images?.length > 0 
    ? perfume.images 
    : ['https://images.pexels.com/photos/755992/pexels-photo-755992.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940'];

  const whatsappNumber = settings?.whatsapp_number || '5563991338936';
  const whatsappMessage = encodeURIComponent(`Olá! Gostaria de saber mais sobre o perfume ${perfume.name} (${perfume.brand}).`);

  return (
    <main className="pt-20 md:pt-24 min-h-screen bg-zinc-50" data-testid="product-page">
      {/* Breadcrumb */}
      <div className="bg-white border-b border-zinc-100 py-4">
        <div className="max-w-[1600px] mx-auto px-6 md:px-12">
          <nav className="text-xs text-zinc-500">
            <Link to="/" className="hover:text-[#d4af37]">Início</Link>
            <span className="mx-2">/</span>
            <Link to="/catalogo" className="hover:text-[#d4af37]">Catálogo</Link>
            <span className="mx-2">/</span>
            <span className="text-zinc-900">{perfume.name}</span>
          </nav>
        </div>
      </div>

      {/* Main Product Section */}
      <div className="bg-white">
        <div className="max-w-[1600px] mx-auto px-6 md:px-12 py-8 md:py-12">
          <div className="grid md:grid-cols-2 gap-8 md:gap-12 lg:gap-16">
            {/* Images */}
            <div className="space-y-4">
              <div className="relative aspect-square bg-zinc-50 overflow-hidden">
                <img
                  src={images[selectedImage]}
                  alt={perfume.name}
                  className="w-full h-full object-contain"
                  data-testid="product-main-image"
                />
                
                {/* Badges */}
                <div className="absolute top-4 left-4 flex flex-col gap-2">
                  {perfume.is_featured && (
                    <span className="bg-zinc-900 text-white text-[10px] uppercase tracking-wider px-3 py-1">
                      Destaque
                    </span>
                  )}
                  {hasDiscount && (
                    <span className="bg-[#d4af37] text-white text-[10px] uppercase tracking-wider px-3 py-1">
                      -{discountPercent}%
                    </span>
                  )}
                </div>

                {/* Image Navigation */}
                {images.length > 1 && (
                  <>
                    <button
                      onClick={() => setSelectedImage(prev => prev === 0 ? images.length - 1 : prev - 1)}
                      className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 flex items-center justify-center hover:bg-white transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setSelectedImage(prev => prev === images.length - 1 ? 0 : prev + 1)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 flex items-center justify-center hover:bg-white transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              {/* Thumbnails */}
              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {images.map((img, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedImage(index)}
                      className={`shrink-0 w-20 h-20 bg-zinc-50 overflow-hidden border-2 transition-colors ${
                        selectedImage === index ? 'border-[#d4af37]' : 'border-transparent'
                      }`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Info */}
            <div className="space-y-6">
              {/* Brand Logo */}
              <div className="flex items-center gap-3">
                <img src={LOGO_URL} alt="IE" className="w-14 h-14" />
                <p className="text-xs uppercase tracking-[0.2em] text-zinc-400">
                  {perfume.brand}
                </p>
              </div>

              <div>
                <h1 className="font-serif text-3xl md:text-4xl mb-2" data-testid="product-name">
                  {perfume.name}
                </h1>
                <p className="text-zinc-500">{perfume.volume_ml}ml</p>
              </div>

              {/* Rating Summary */}
              {ratings && ratings.total_votes > 0 && (
                <div className="flex items-center gap-2">
                  <Star className="w-5 h-5 fill-[#d4af37] text-[#d4af37]" />
                  <span className="font-medium">{ratings.average_score?.toFixed(1)}</span>
                  <span className="text-zinc-400">({ratings.total_votes} avaliações)</span>
                </div>
              )}

              {/* Price */}
              <div className="flex items-baseline gap-3">
                <span className="font-serif text-3xl text-[#d4af37]" data-testid="product-price">
                  R$ {perfume.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
                {hasDiscount && (
                  <span className="text-xl text-zinc-400 line-through">
                    R$ {perfume.original_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                )}
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-2">
                <span className="text-xs uppercase tracking-wider bg-zinc-100 px-3 py-1.5 border border-zinc-200">
                  {perfume.gender === 'masculine' ? 'Masculino' : perfume.gender === 'feminine' ? 'Feminino' : 'Unissex'}
                </span>
                <span className="text-xs uppercase tracking-wider bg-zinc-100 px-3 py-1.5 border border-zinc-200">
                  {perfume.olfactory_family}
                </span>
                {perfume.launch_year && (
                  <span className="text-xs uppercase tracking-wider bg-zinc-100 px-3 py-1.5 border border-zinc-200">
                    {perfume.launch_year}
                  </span>
                )}
              </div>

              {/* Stock Status */}
              <div>
                {perfume.stock > 0 ? (
                  <p className="text-sm text-green-600 flex items-center gap-2">
                    <span className="w-2 h-2 bg-green-500 rounded-full" />
                    Em estoque ({perfume.stock} unidades)
                  </p>
                ) : (
                  <p className="text-sm text-red-600 flex items-center gap-2">
                    <span className="w-2 h-2 bg-red-500 rounded-full" />
                    Produto esgotado
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Button
                  onClick={() => addToCart(perfume)}
                  disabled={perfume.stock === 0}
                  className="flex-1 rounded-none h-12 bg-zinc-900 hover:bg-zinc-800"
                  data-testid="add-to-cart-button"
                >
                  <ShoppingBag className="w-4 h-4 mr-2" />
                  Adicionar ao Carrinho
                </Button>
                <Button
                  variant="outline"
                  className="rounded-none h-12 border-[#d4af37] text-[#d4af37] hover:bg-[#d4af37] hover:text-white"
                  asChild
                >
                  <a 
                    href={`https://wa.me/${whatsappNumber}?text=${whatsappMessage}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="whatsapp-button"
                  >
                    <MessageCircle className="w-4 h-4 mr-2" />
                    WhatsApp
                  </a>
                </Button>
              </div>

              {/* Description */}
              <div className="border-t border-zinc-200 pt-6">
                <h3 className="text-xs uppercase tracking-[0.2em] text-zinc-400 mb-3">Descrição</h3>
                <p className="text-zinc-600 leading-relaxed" data-testid="product-description">
                  {perfume.description}
                </p>
              </div>

              {/* Quote */}
              <div className="bg-zinc-50 p-4 border-l-2 border-[#d4af37]">
                <p className="text-sm italic text-zinc-600">
                  "{quote.quote}"
                </p>
                <p className="text-xs text-zinc-400 mt-1">– {quote.author}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Accords Section - Fragrantica Style */}
      {perfume.accords?.length > 0 && (
        <div className="bg-white border-t border-zinc-100">
          <div className="max-w-[800px] mx-auto px-6 md:px-12 py-12">
            <AccordsList accords={perfume.accords} />
          </div>
        </div>
      )}

      {/* Olfactory Pyramid */}
      {perfume.pyramid && (
        <div className="bg-zinc-50 border-t border-zinc-100">
          <div className="max-w-[1200px] mx-auto px-6 md:px-12 py-12">
            <OlfactoryPyramid pyramid={perfume.pyramid} />
          </div>
        </div>
      )}

      {/* User Ratings Section */}
      <div className="bg-white border-t border-zinc-100">
        <div className="max-w-[1200px] mx-auto px-6 md:px-12 py-12">
          <UserRatings 
            ratings={ratings} 
            onVote={handleVote}
          />
        </div>
      </div>

      {/* Comments Section */}
      <CommentsSection perfumeId={id} />
    </main>
  );
};

// Comments Section Component
const CommentsSection = ({ perfumeId }) => {
  const { user } = useApp();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [rating, setRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const fetchComments = async () => {
      try {
        const res = await perfumeApi.getComments(perfumeId);
        setComments(res.data);
      } catch (error) {
        console.error('Error fetching comments:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchComments();
  }, [perfumeId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setSubmitting(true);
    try {
      await perfumeApi.addComment(perfumeId, {
        content: newComment,
        rating: rating || null
      });
      setNewComment('');
      setRating(0);
      setSubmitted(true);
    } catch (error) {
      console.error('Error submitting comment:', error);
      if (error.response?.status === 401) {
        alert('Faça login para comentar');
      } else {
        alert('Erro ao enviar comentário');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const getLoyaltyBadgeColor = (level) => {
    switch (level) {
      case 'platinum': return 'bg-gradient-to-r from-zinc-300 to-zinc-500 text-zinc-900';
      case 'gold': return 'bg-yellow-500 text-yellow-900';
      case 'silver': return 'bg-zinc-400 text-white';
      default: return 'bg-amber-700 text-white';
    }
  };

  return (
    <div className="bg-zinc-50 border-t border-zinc-100">
      <div className="max-w-[1200px] mx-auto px-6 md:px-12 py-12">
        <h2 className="text-xs uppercase tracking-[0.2em] text-zinc-400 mb-6 text-center">
          Comentários dos Clientes
        </h2>

        {/* Comment Form */}
        {user ? (
          submitted ? (
            <div className="mb-8 p-4 bg-green-50 border border-green-200 text-green-800 text-center">
              Obrigado! Seu comentário foi enviado e será revisado pela nossa equipe.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mb-8 max-w-xl mx-auto">
              <div className="mb-4">
                <label className="block text-xs uppercase tracking-wider text-zinc-500 mb-2">
                  Sua avaliação (opcional)
                </label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className={`p-1 transition-colors ${
                        star <= rating ? 'text-yellow-500' : 'text-zinc-300'
                      }`}
                    >
                      <Star className="w-6 h-6 fill-current" />
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Compartilhe sua experiência com esta fragrância..."
                className="w-full p-3 border border-zinc-200 rounded-none text-sm resize-none focus:outline-none focus:border-zinc-400"
                rows={4}
                required
              />
              <Button
                type="submit"
                className="mt-3 rounded-none"
                disabled={submitting || !newComment.trim()}
              >
                {submitting ? 'Enviando...' : 'Enviar Comentário'}
              </Button>
            </form>
          )
        ) : (
          <div className="mb-8 p-4 bg-zinc-100 text-center text-zinc-600 text-sm">
            <Link to="/login" className="text-[#d4af37] hover:underline">Faça login</Link> para deixar um comentário
          </div>
        )}

        {/* Comments List */}
        {loading ? (
          <div className="text-center text-zinc-500">Carregando comentários...</div>
        ) : comments.length === 0 ? (
          <div className="text-center text-zinc-500">
            Seja o primeiro a comentar sobre esta fragrância!
          </div>
        ) : (
          <div className="space-y-4 max-w-2xl mx-auto">
            {comments.map((comment) => (
              <div key={comment.id} className="bg-white p-4 border border-zinc-100">
                <div className="flex items-center gap-3 mb-2">
                  <span className="font-medium text-sm">{comment.user?.name || 'Cliente'}</span>
                  {comment.user?.loyalty_level && comment.user.loyalty_level !== 'bronze' && (
                    <span className={`text-xs px-2 py-0.5 rounded-full ${getLoyaltyBadgeColor(comment.user.loyalty_level)}`}>
                      {comment.user.loyalty_level}
                    </span>
                  )}
                  {comment.rating && (
                    <span className="flex items-center text-yellow-500 text-sm">
                      <Star className="w-4 h-4 fill-current mr-1" />
                      {comment.rating}
                    </span>
                  )}
                </div>
                <p className="text-sm text-zinc-600">{comment.content}</p>
                <p className="text-xs text-zinc-400 mt-2">
                  {new Date(comment.created_at).toLocaleDateString('pt-BR')}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductPage;
