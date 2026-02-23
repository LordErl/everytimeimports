import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { loyaltyApi, adminApi } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { 
  Star, 
  Gift, 
  ShoppingBag, 
  Clock, 
  ChevronRight,
  Medal,
  TrendingUp,
  Package
} from 'lucide-react';

const LEVEL_COLORS = {
  bronze: 'bg-orange-100 text-orange-800 border-orange-300',
  silver: 'bg-zinc-100 text-zinc-800 border-zinc-300',
  gold: 'bg-yellow-100 text-yellow-800 border-yellow-400',
  platinum: 'bg-purple-100 text-purple-800 border-purple-300'
};

const LEVEL_BENEFITS = {
  bronze: { discount: 0, multiplier: 1, description: 'Nível inicial' },
  silver: { discount: 5, multiplier: 1.5, description: '5% de desconto em todas as compras' },
  gold: { discount: 10, multiplier: 2, description: '10% de desconto + pontos em dobro' },
  platinum: { discount: 15, multiplier: 3, description: '15% de desconto + pontos triplos' }
};

const ProfilePage = () => {
  const navigate = useNavigate();
  const { user, logout, settings } = useApp();
  const [transactions, setTransactions] = useState([]);
  const [orders, setOrders] = useState([]);
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    const fetchData = async () => {
      try {
        const [transRes, levelsRes] = await Promise.all([
          loyaltyApi.getMyTransactions(20),
          loyaltyApi.getLevels()
        ]);
        setTransactions(transRes.data || []);
        setLevels(levelsRes.data || []);
      } catch (error) {
        console.error('Error fetching profile data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, navigate]);

  if (!user) return null;

  const currentLevel = user.loyalty_level || 'bronze';
  const levelInfo = LEVEL_BENEFITS[currentLevel];
  const pointsValue = settings?.points_value || 0.01;

  // Calculate progress to next level
  const levelThresholds = { bronze: 0, silver: 500, gold: 2000, platinum: 5000 };
  const levelOrder = ['bronze', 'silver', 'gold', 'platinum'];
  const currentLevelIndex = levelOrder.indexOf(currentLevel);
  const nextLevel = currentLevelIndex < 3 ? levelOrder[currentLevelIndex + 1] : null;
  const nextThreshold = nextLevel ? levelThresholds[nextLevel] : null;
  const progressPercentage = nextThreshold 
    ? Math.min(100, ((user.total_spent || 0) / nextThreshold) * 100)
    : 100;

  return (
    <div className="min-h-screen bg-zinc-50 py-12 pt-28" data-testid="profile-page">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-serif text-3xl mb-2">Minha Conta</h1>
          <p className="text-zinc-500">Olá, {user.name}</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {/* Level Card */}
          <Card className="rounded-none">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${LEVEL_COLORS[currentLevel]}`}>
                  <Medal className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs text-zinc-500 uppercase tracking-wider">Nível</p>
                  <p className="font-serif text-xl capitalize">{currentLevel}</p>
                </div>
              </div>
              <p className="text-sm text-zinc-600">{levelInfo.description}</p>
              
              {nextLevel && (
                <div className="mt-4 pt-4 border-t">
                  <div className="flex justify-between text-xs mb-2">
                    <span>Progresso para {nextLevel}</span>
                    <span>{progressPercentage.toFixed(0)}%</span>
                  </div>
                  <div className="h-2 bg-zinc-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-[#d4af37] transition-all"
                      style={{ width: `${progressPercentage}%` }}
                    />
                  </div>
                  <p className="text-xs text-zinc-500 mt-2">
                    Gaste mais R$ {((nextThreshold - (user.total_spent || 0))).toFixed(2)} para subir de nível
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Points Card */}
          <Card className="rounded-none">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-[#d4af37]/10 flex items-center justify-center">
                  <Star className="w-6 h-6 text-[#d4af37]" />
                </div>
                <div>
                  <p className="text-xs text-zinc-500 uppercase tracking-wider">Pontos</p>
                  <p className="font-serif text-2xl">{user.loyalty_points || 0}</p>
                </div>
              </div>
              <p className="text-sm text-zinc-600">
                Equivalente a <strong>R$ {((user.loyalty_points || 0) * pointsValue).toFixed(2)}</strong> em descontos
              </p>
              <p className="text-xs text-zinc-500 mt-2">
                Multiplicador atual: {levelInfo.multiplier}x
              </p>
            </CardContent>
          </Card>

          {/* Stats Card */}
          <Card className="rounded-none">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="text-xs text-zinc-500 uppercase tracking-wider">Total em Compras</p>
                  <p className="font-serif text-2xl">
                    R$ {(user.total_spent || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                </div>
              </div>
              <p className="text-sm text-zinc-600">
                {levelInfo.discount > 0 
                  ? `Você tem ${levelInfo.discount}% de desconto em todas as compras!`
                  : 'Continue comprando para desbloquear descontos!'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Level Benefits */}
        <Card className="rounded-none mb-8">
          <CardHeader>
            <CardTitle>Benefícios do Clube de Fidelidade</CardTitle>
            <CardDescription>Confira os benefícios de cada nível</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-4 gap-4">
              {levelOrder.map((level) => (
                <div 
                  key={level}
                  className={`p-4 border-2 ${
                    currentLevel === level 
                      ? 'border-[#d4af37] bg-[#d4af37]/5' 
                      : 'border-zinc-200'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Medal className={`w-5 h-5 ${
                      level === 'bronze' ? 'text-orange-500' :
                      level === 'silver' ? 'text-zinc-400' :
                      level === 'gold' ? 'text-yellow-500' :
                      'text-purple-500'
                    }`} />
                    <span className="font-medium capitalize">{level}</span>
                    {currentLevel === level && (
                      <span className="text-xs bg-[#d4af37] text-white px-2 py-0.5">Atual</span>
                    )}
                  </div>
                  <ul className="text-sm text-zinc-600 space-y-1">
                    <li>{LEVEL_BENEFITS[level].discount}% de desconto</li>
                    <li>Pontos x{LEVEL_BENEFITS[level].multiplier}</li>
                    <li className="text-xs text-zinc-500">
                      A partir de R$ {levelThresholds[level]}
                    </li>
                  </ul>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Transactions */}
        <Card className="rounded-none mb-8">
          <CardHeader>
            <CardTitle>Histórico de Pontos</CardTitle>
          </CardHeader>
          <CardContent>
            {transactions.length === 0 ? (
              <p className="text-zinc-500 text-center py-8">
                Você ainda não tem transações de pontos.
              </p>
            ) : (
              <div className="space-y-3">
                {transactions.map((tx, index) => (
                  <div key={tx.id || index} className="flex items-center justify-between py-3 border-b last:border-0">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        tx.points > 0 ? 'bg-green-100' : 'bg-red-100'
                      }`}>
                        {tx.points > 0 ? (
                          <TrendingUp className="w-4 h-4 text-green-600" />
                        ) : (
                          <Gift className="w-4 h-4 text-red-600" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{tx.description}</p>
                        <p className="text-xs text-zinc-500">
                          {new Date(tx.created_at).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>
                    <span className={`font-medium ${tx.points > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {tx.points > 0 ? '+' : ''}{tx.points}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex flex-wrap gap-4">
          <Button asChild variant="outline" className="rounded-none">
            <Link to="/catalogo">
              <ShoppingBag className="w-4 h-4 mr-2" />
              Continuar Comprando
            </Link>
          </Button>
          <Button asChild variant="outline" className="rounded-none">
            <Link to="/rastrear">
              <Package className="w-4 h-4 mr-2" />
              Rastrear Pedido
            </Link>
          </Button>
          <Button 
            variant="outline" 
            className="rounded-none text-red-600 hover:text-red-700"
            onClick={logout}
          >
            Sair da Conta
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
