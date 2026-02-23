import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { useApp } from '../../context/AppContext';
import { leadApi } from '../../lib/api';
import { getRandomQuote } from '../../lib/quotes';
import { Instagram, Facebook, MessageCircle } from 'lucide-react';

const LOGO_URL = "https://customer-assets.emergentagent.com/job_luxury-fragrances-6/artifacts/a5jto6eo_ICONE.webp";

export const Footer = () => {
  const { lead, settings } = useApp();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const quote = useMemo(() => getRandomQuote(true), []);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email || !lead?.id) return;
    
    try {
      await leadApi.subscribe(lead.id, email);
      setSubscribed(true);
      setEmail('');
    } catch (error) {
      console.error('Subscribe error:', error);
    }
  };

  const whatsappNumber = settings?.whatsapp_number || '5563991338936';

  return (
    <footer className="bg-zinc-900 text-white" data-testid="footer">
      {/* Quote Banner */}
      <div className="border-b border-zinc-800 py-8">
        <div className="max-w-[1600px] mx-auto px-6 md:px-12 text-center">
          <p className="text-lg italic text-zinc-300 mb-1">
            "{quote.quote}"
          </p>
          <p className="text-sm text-[#d4af37]">– {quote.author}</p>
        </div>
      </div>
      
      <div className="max-w-[1600px] mx-auto px-6 md:px-12 py-16 md:py-24">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          {/* Brand */}
          <div className="md:col-span-1">
            <div className="flex flex-col items-start gap-4 mb-6">
              <img src={LOGO_URL} alt="IE" className="w-24 h-24" />
              <span className="font-serif text-2xl text-[#d4af37]">IMPORTSEVERYTIME</span>
            </div>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Perfumes de luxo importados com a melhor curadoria para você.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="text-xs uppercase tracking-[0.2em] text-zinc-400 mb-4">Navegação</h4>
            <ul className="space-y-3">
              <li>
                <Link to="/catalogo" className="text-sm hover:text-[#d4af37] transition-colors">
                  Catálogo
                </Link>
              </li>
              <li>
                <Link to="/catalogo?gender=feminine" className="text-sm hover:text-[#d4af37] transition-colors">
                  Feminino
                </Link>
              </li>
              <li>
                <Link to="/catalogo?gender=masculine" className="text-sm hover:text-[#d4af37] transition-colors">
                  Masculino
                </Link>
              </li>
              <li>
                <Link to="/catalogo?is_promotion=true" className="text-sm hover:text-[#d4af37] transition-colors">
                  Promoções
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-xs uppercase tracking-[0.2em] text-zinc-400 mb-4">Contato</h4>
            <ul className="space-y-3">
              <li>
                <a 
                  href={`https://wa.me/${whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm hover:text-[#d4af37] transition-colors flex items-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp
                </a>
              </li>
              <li>
                <a href="mailto:contato@importseverytime.com" className="text-sm hover:text-[#d4af37] transition-colors">
                  contato@importseverytime.com
                </a>
              </li>
            </ul>
            <div className="flex gap-4 mt-6">
              <a href="#" className="hover:text-[#d4af37] transition-colors">
                <Instagram className="w-5 h-5" />
              </a>
              <a href="#" className="hover:text-[#d4af37] transition-colors">
                <Facebook className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="text-xs uppercase tracking-[0.2em] text-zinc-400 mb-4">Newsletter</h4>
            {subscribed ? (
              <p className="text-sm text-[#d4af37]">Obrigado por se inscrever!</p>
            ) : (
              <form onSubmit={handleSubscribe} className="space-y-3">
                <p className="text-sm text-zinc-400">
                  Receba novidades e ofertas exclusivas
                </p>
                <Input
                  type="email"
                  placeholder="Seu e-mail"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-zinc-800 border-zinc-700 rounded-none text-white placeholder:text-zinc-500"
                  data-testid="newsletter-input"
                />
                <Button 
                  type="submit" 
                  className="w-full rounded-none bg-white text-zinc-900 hover:bg-zinc-100"
                  data-testid="newsletter-submit"
                >
                  Inscrever-se
                </Button>
              </form>
            )}
          </div>
        </div>

        {/* Bottom */}
        <div className="border-t border-zinc-800 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs text-zinc-500">
            © {new Date().getFullYear()} Imports Every Time. Todos os direitos reservados.
          </p>
          <div className="flex gap-6">
            <Link to="/admin" className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors">
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
