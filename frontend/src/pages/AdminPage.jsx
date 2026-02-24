import React, { useState, useEffect, useContext } from 'react';
import { Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import { adminAuthApi, adminApi, perfumeApi } from '../lib/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Sheet, SheetContent, SheetTrigger } from '../components/ui/sheet';
import { 
  LayoutDashboard, 
  Package, 
  Users, 
  ShoppingCart, 
  Tag, 
  Settings, 
  LogOut,
  Plus,
  Edit,
  Trash2,
  Menu,
  AlertCircle,
  TrendingUp,
  DollarSign,
  MessageSquare,
  Mail,
  Check,
  X,
  Send,
  Ticket,
  MessageCircle,
  BarChart3,
  ShoppingBag,
  RefreshCw,
  Filter,
  CheckSquare,
  Square,
  Eye,
  Calendar,
  PieChart,
  Award
} from 'lucide-react';

// Import refactored admin pages
import { 
  AnalyticsDashboard, 
  AbandonedCartsPage, 
  CampaignsPage as CampaignsPageNew, 
  ReportsPage as ReportsPageNew 
} from '../components/admin/pages';

// Admin Context
const AdminContext = React.createContext(null);

const useAdmin = () => {
  const context = React.useContext(AdminContext);
  if (!context) throw new Error('useAdmin must be used within AdminProvider');
  return context;
};

// Admin Login Component
const AdminLogin = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isSetup, setIsSetup] = useState(false);
  const [name, setName] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isSetup) {
        const res = await adminAuthApi.setup({ name, email, password });
        localStorage.setItem('admin_token', res.data.token);
        onLogin(res.data.admin);
      } else {
        const res = await adminAuthApi.login({ email, password });
        localStorage.setItem('admin_token', res.data.token);
        onLogin(res.data.admin);
      }
    } catch (err) {
      const detail = err.response?.data?.detail || 'Erro ao fazer login';
      if (detail.includes('Admin already exists')) {
        setError('Administrador já existe. Faça login.');
        setIsSetup(false);
      } else if (detail.includes('Invalid credentials') && !isSetup) {
        setError('Credenciais inválidas. Se é o primeiro acesso, clique em "Primeiro Acesso".');
      } else {
        setError(detail);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 p-6" data-testid="admin-login">
      <Card className="w-full max-w-md rounded-none">
        <CardHeader className="text-center">
          <CardTitle className="font-serif text-2xl">Administração</CardTitle>
          <CardDescription>
            {isSetup ? 'Criar primeiro administrador' : 'Faça login para continuar'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 text-sm">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSetup && (
              <div>
                <Label className="text-xs uppercase tracking-wider">Nome</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="rounded-none mt-1"
                  required
                  data-testid="admin-name"
                />
              </div>
            )}
            <div>
              <Label className="text-xs uppercase tracking-wider">E-mail</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-none mt-1"
                required
                data-testid="admin-email"
              />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Senha</Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="rounded-none mt-1"
                required
                data-testid="admin-password"
              />
            </div>
            <Button
              type="submit"
              className="w-full rounded-none h-12 bg-zinc-900 hover:bg-zinc-800"
              disabled={loading}
              data-testid="admin-submit"
            >
              {loading ? 'Carregando...' : isSetup ? 'Criar Administrador' : 'Entrar'}
            </Button>
          </form>
          <button
            onClick={() => setIsSetup(!isSetup)}
            className="w-full mt-4 text-sm text-zinc-500 hover:text-zinc-900"
          >
            {isSetup ? 'Já tenho conta' : 'Primeiro Acesso'}
          </button>
        </CardContent>
      </Card>
    </div>
  );
};

// Sidebar Component
const Sidebar = ({ admin, onLogout, isMobile = false }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const links = [
    { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', exact: true },
    { to: '/admin/analytics', icon: PieChart, label: 'Analytics' },
    { to: '/admin/produtos', icon: Package, label: 'Produtos' },
    { to: '/admin/leads', icon: Users, label: 'Leads' },
    { to: '/admin/pedidos', icon: ShoppingCart, label: 'Pedidos' },
    { to: '/admin/promocoes', icon: Tag, label: 'Promocoes' },
    { to: '/admin/cupons', icon: Ticket, label: 'Cupons' },
    { to: '/admin/abandonados', icon: ShoppingBag, label: 'Carrinhos Abandonados' },
    { to: '/admin/comentarios', icon: MessageSquare, label: 'Comentarios' },
    { to: '/admin/campanhas', icon: Mail, label: 'Campanhas' },
    { to: '/admin/relatorios', icon: BarChart3, label: 'Relatorios' },
    { to: '/admin/fidelidade', icon: Award, label: 'Fidelidade' },
    { to: '/admin/configuracoes', icon: Settings, label: 'Configuracoes' },
  ];

  const isActive = (link) => {
    if (link.exact) return location.pathname === link.to;
    return location.pathname.startsWith(link.to);
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    onLogout();
    navigate('/admin');
  };

  return (
    <div className={`flex flex-col h-full bg-zinc-900 text-white ${isMobile ? '' : 'w-64'}`}>
      <div className="p-6 border-b border-zinc-800">
        <Link to="/admin" className="font-serif text-xl">ADMIN</Link>
        <p className="text-xs text-zinc-500 mt-1">{admin?.email}</p>
      </div>
      
      <nav className="flex-1 p-4 space-y-1">
        {links.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className={`flex items-center gap-3 px-4 py-3 rounded-none text-sm transition-colors ${
              isActive(link) 
                ? 'bg-zinc-800 text-white' 
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
            }`}
          >
            <link.icon className="w-4 h-4" />
            {link.label}
          </Link>
        ))}
      </nav>

      <div className="p-4 border-t border-zinc-800">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 w-full text-sm text-zinc-400 hover:text-white transition-colors"
          data-testid="admin-logout"
        >
          <LogOut className="w-4 h-4" />
          Sair
        </button>
        <Link
          to="/"
          className="flex items-center gap-3 px-4 py-2 mt-2 text-xs text-zinc-500 hover:text-zinc-400"
        >
          Voltar para a loja
        </Link>
      </div>
    </div>
  );
};

// Dashboard Component
const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await adminApi.getStats();
        setStats(res.data);
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) {
    return <div className="p-6">Carregando...</div>;
  }

  const statCards = [
    { label: 'Total de Produtos', value: stats?.totals?.perfumes || 0, icon: Package, color: 'bg-blue-500' },
    { label: 'Leads Capturados', value: stats?.totals?.leads || 0, icon: Users, color: 'bg-green-500' },
    { label: 'Pedidos', value: stats?.totals?.orders || 0, icon: ShoppingCart, color: 'bg-purple-500' },
    { label: 'Pedidos Pendentes', value: stats?.pending?.orders || 0, icon: AlertCircle, color: 'bg-yellow-500' },
    { label: 'Estoque Baixo', value: stats?.alerts?.low_stock || 0, icon: TrendingUp, color: 'bg-red-500' },
    { label: 'Receita Total', value: `R$ ${(stats?.totals?.revenue || 0).toLocaleString('pt-BR')}`, icon: DollarSign, color: 'bg-emerald-500' },
  ];

  return (
    <div className="p-6" data-testid="admin-dashboard">
      <h1 className="font-serif text-2xl mb-6">Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((stat, index) => (
          <Card key={index} className="rounded-none">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className={`${stat.color} p-3 rounded-none text-white`}>
                  <stat.icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-zinc-500 uppercase tracking-wider">{stat.label}</p>
                  <p className="text-2xl font-semibold">{stat.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

// Products Management
const ProductsPage = () => {
  const [perfumes, setPerfumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingPerfume, setEditingPerfume] = useState(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const fetchPerfumes = async () => {
    try {
      const res = await perfumeApi.getAll({});
      setPerfumes(res.data);
    } catch (error) {
      console.error('Error fetching perfumes:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPerfumes();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir este produto?')) return;
    try {
      await adminApi.deletePerfume(id);
      fetchPerfumes();
    } catch (error) {
      console.error('Error deleting perfume:', error);
    }
  };

  const handleSave = async (data) => {
    try {
      if (editingPerfume?.id) {
        await adminApi.updatePerfume(editingPerfume.id, data);
      } else {
        await adminApi.createPerfume(data);
      }
      setIsDialogOpen(false);
      setEditingPerfume(null);
      fetchPerfumes();
    } catch (error) {
      console.error('Error saving perfume:', error);
    }
  };

  return (
    <div className="p-6" data-testid="admin-products">
      <div className="flex justify-between items-center mb-6">
        <h1 className="font-serif text-2xl">Produtos</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button 
              className="rounded-none"
              onClick={() => setEditingPerfume(null)}
              data-testid="add-product-button"
            >
              <Plus className="w-4 h-4 mr-2" />
              Novo Produto
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-serif">
                {editingPerfume ? 'Editar Produto' : 'Novo Produto'}
              </DialogTitle>
            </DialogHeader>
            <ProductForm 
              perfume={editingPerfume} 
              onSave={handleSave}
              onCancel={() => setIsDialogOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <p>Carregando...</p>
      ) : (
        <Card className="rounded-none">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead>Marca</TableHead>
                <TableHead>Preço</TableHead>
                <TableHead>Estoque</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {perfumes.map((perfume) => (
                <TableRow key={perfume.id}>
                  <TableCell className="font-medium">{perfume.name}</TableCell>
                  <TableCell>{perfume.brand}</TableCell>
                  <TableCell>R$ {perfume.price.toLocaleString('pt-BR')}</TableCell>
                  <TableCell>
                    <span className={perfume.stock < 5 ? 'text-red-600' : ''}>
                      {perfume.stock}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {perfume.is_featured && (
                        <span className="text-xs bg-zinc-100 px-2 py-0.5">Destaque</span>
                      )}
                      {perfume.is_promotion && (
                        <span className="text-xs bg-yellow-100 px-2 py-0.5">Promo</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingPerfume(perfume);
                          setIsDialogOpen(true);
                        }}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(perfume.id)}
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
};

// Product Form Component
const ProductForm = ({ perfume, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    name: perfume?.name || '',
    brand: perfume?.brand || '',
    description: perfume?.description || '',
    price: perfume?.price || '',
    original_price: perfume?.original_price || '',
    volume_ml: perfume?.volume_ml || 100,
    gender: perfume?.gender || 'unisex',
    olfactory_family: perfume?.olfactory_family || 'woody',
    stock: perfume?.stock || 0,
    is_featured: perfume?.is_featured || false,
    is_promotion: perfume?.is_promotion || false,
    launch_year: perfume?.launch_year || '',
    images: perfume?.images?.join('\n') || '',
    pyramid: {
      top_notes: perfume?.pyramid?.top_notes?.map(n => n.name).join(', ') || '',
      heart_notes: perfume?.pyramid?.heart_notes?.map(n => n.name).join(', ') || '',
      base_notes: perfume?.pyramid?.base_notes?.map(n => n.name).join(', ') || '',
    },
    accords: perfume?.accords?.map(a => `${a.name}:${a.percentage}`).join('\n') || '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const parseNotes = (str) => str.split(',').map(s => s.trim()).filter(Boolean).map(name => ({ name }));
    const parseAccords = (str) => str.split('\n').map(s => {
      const [name, percentage] = s.split(':');
      return name?.trim() ? { name: name.trim(), percentage: parseInt(percentage) || 50 } : null;
    }).filter(Boolean);

    const data = {
      name: formData.name,
      brand: formData.brand,
      description: formData.description,
      price: parseFloat(formData.price),
      original_price: formData.original_price ? parseFloat(formData.original_price) : null,
      volume_ml: parseInt(formData.volume_ml),
      gender: formData.gender,
      olfactory_family: formData.olfactory_family,
      stock: parseInt(formData.stock),
      is_featured: formData.is_featured,
      is_promotion: formData.is_promotion,
      launch_year: formData.launch_year ? parseInt(formData.launch_year) : null,
      images: formData.images.split('\n').map(s => s.trim()).filter(Boolean),
      pyramid: {
        top_notes: parseNotes(formData.pyramid.top_notes),
        heart_notes: parseNotes(formData.pyramid.heart_notes),
        base_notes: parseNotes(formData.pyramid.base_notes),
      },
      accords: parseAccords(formData.accords),
    };

    onSave(data);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" data-testid="product-form">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="text-xs uppercase tracking-wider">Nome</Label>
          <Input
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="rounded-none mt-1"
            required
          />
        </div>
        <div>
          <Label className="text-xs uppercase tracking-wider">Marca</Label>
          <Input
            value={formData.brand}
            onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
            className="rounded-none mt-1"
            required
          />
        </div>
      </div>

      <div>
        <Label className="text-xs uppercase tracking-wider">Descrição</Label>
        <Textarea
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          className="rounded-none mt-1"
          rows={3}
          required
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label className="text-xs uppercase tracking-wider">Preço (R$)</Label>
          <Input
            type="number"
            step="0.01"
            value={formData.price}
            onChange={(e) => setFormData({ ...formData, price: e.target.value })}
            className="rounded-none mt-1"
            required
          />
        </div>
        <div>
          <Label className="text-xs uppercase tracking-wider">Preço Original</Label>
          <Input
            type="number"
            step="0.01"
            value={formData.original_price}
            onChange={(e) => setFormData({ ...formData, original_price: e.target.value })}
            className="rounded-none mt-1"
            placeholder="Opcional"
          />
        </div>
        <div>
          <Label className="text-xs uppercase tracking-wider">Volume (ml)</Label>
          <Input
            type="number"
            value={formData.volume_ml}
            onChange={(e) => setFormData({ ...formData, volume_ml: e.target.value })}
            className="rounded-none mt-1"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label className="text-xs uppercase tracking-wider">Gênero</Label>
          <Select value={formData.gender} onValueChange={(v) => setFormData({ ...formData, gender: v })}>
            <SelectTrigger className="rounded-none mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="masculine">Masculino</SelectItem>
              <SelectItem value="feminine">Feminino</SelectItem>
              <SelectItem value="unisex">Unissex</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs uppercase tracking-wider">Família Olfativa</Label>
          <Select value={formData.olfactory_family} onValueChange={(v) => setFormData({ ...formData, olfactory_family: v })}>
            <SelectTrigger className="rounded-none mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="woody">Amadeirado</SelectItem>
              <SelectItem value="floral">Floral</SelectItem>
              <SelectItem value="oriental">Oriental</SelectItem>
              <SelectItem value="fresh">Fresco</SelectItem>
              <SelectItem value="citrus">Cítrico</SelectItem>
              <SelectItem value="aromatic">Aromático</SelectItem>
              <SelectItem value="gourmand">Gourmand</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs uppercase tracking-wider">Estoque</Label>
          <Input
            type="number"
            value={formData.stock}
            onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
            className="rounded-none mt-1"
            required
          />
        </div>
      </div>

      <div className="flex gap-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.is_featured}
            onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
          />
          <span className="text-sm">Destaque</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.is_promotion}
            onChange={(e) => setFormData({ ...formData, is_promotion: e.target.checked })}
          />
          <span className="text-sm">Em Promoção</span>
        </label>
      </div>

      <div>
        <Label className="text-xs uppercase tracking-wider">URLs das Imagens (uma por linha)</Label>
        <Textarea
          value={formData.images}
          onChange={(e) => setFormData({ ...formData, images: e.target.value })}
          className="rounded-none mt-1"
          rows={2}
          placeholder="https://exemplo.com/imagem1.jpg"
        />
      </div>

      <div className="border-t pt-4">
        <h4 className="text-sm font-medium mb-3">Pirâmide Olfativa</h4>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Notas de Topo (separadas por vírgula)</Label>
            <Input
              value={formData.pyramid.top_notes}
              onChange={(e) => setFormData({ 
                ...formData, 
                pyramid: { ...formData.pyramid, top_notes: e.target.value }
              })}
              className="rounded-none mt-1"
              placeholder="Bergamota, Limão, Lavanda"
            />
          </div>
          <div>
            <Label className="text-xs">Notas de Coração</Label>
            <Input
              value={formData.pyramid.heart_notes}
              onChange={(e) => setFormData({ 
                ...formData, 
                pyramid: { ...formData.pyramid, heart_notes: e.target.value }
              })}
              className="rounded-none mt-1"
              placeholder="Rosa, Jasmim, Íris"
            />
          </div>
          <div>
            <Label className="text-xs">Notas de Fundo</Label>
            <Input
              value={formData.pyramid.base_notes}
              onChange={(e) => setFormData({ 
                ...formData, 
                pyramid: { ...formData.pyramid, base_notes: e.target.value }
              })}
              className="rounded-none mt-1"
              placeholder="Sândalo, Almíscar, Baunilha"
            />
          </div>
        </div>
      </div>

      <div>
        <Label className="text-xs uppercase tracking-wider">Acordes (nome:porcentagem, um por linha)</Label>
        <Textarea
          value={formData.accords}
          onChange={(e) => setFormData({ ...formData, accords: e.target.value })}
          className="rounded-none mt-1"
          rows={3}
          placeholder="Amadeirado:80&#10;Floral:60&#10;Especiado:40"
        />
      </div>

      <div className="flex gap-3 pt-4">
        <Button type="submit" className="rounded-none flex-1" data-testid="save-product">
          Salvar
        </Button>
        <Button type="button" variant="outline" className="rounded-none" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
};

// Leads Page
const LeadsPage = () => {
  const [leads, setLeads] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [leadsRes, statsRes] = await Promise.all([
          adminApi.getLeads({ limit: 100 }),
          adminApi.getLeadStats()
        ]);
        setLeads(leadsRes.data);
        setStats(statsRes.data);
      } catch (error) {
        console.error('Error fetching leads:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="p-6" data-testid="admin-leads">
      <h1 className="font-serif text-2xl mb-6">Leads</h1>

      {stats && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          <Card className="rounded-none">
            <CardContent className="p-4">
              <p className="text-xs text-zinc-500">Total de Leads</p>
              <p className="text-2xl font-semibold">{stats.total_leads}</p>
            </CardContent>
          </Card>
          <Card className="rounded-none">
            <CardContent className="p-4">
              <p className="text-xs text-zinc-500">Inscritos Newsletter</p>
              <p className="text-2xl font-semibold">{stats.subscribed}</p>
            </CardContent>
          </Card>
          <Card className="rounded-none">
            <CardContent className="p-4">
              <p className="text-xs text-zinc-500">Leads Hoje</p>
              <p className="text-2xl font-semibold">{stats.today_leads}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {loading ? (
        <p>Carregando...</p>
      ) : (
        <Card className="rounded-none">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>E-mail</TableHead>
                <TableHead>Nome</TableHead>
                <TableHead>Telefone</TableHead>
                <TableHead>Origem</TableHead>
                <TableHead>Visitas</TableHead>
                <TableHead>Newsletter</TableHead>
                <TableHead>Última Atividade</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.map((lead) => (
                <TableRow key={lead.id}>
                  <TableCell>{lead.email || '-'}</TableCell>
                  <TableCell>{lead.name || '-'}</TableCell>
                  <TableCell>{lead.phone || '-'}</TableCell>
                  <TableCell>{lead.source}</TableCell>
                  <TableCell>{lead.visits}</TableCell>
                  <TableCell>
                    {lead.subscribed_newsletter ? (
                      <span className="text-green-600">Sim</span>
                    ) : (
                      <span className="text-zinc-400">Não</span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-zinc-500">
                    {new Date(lead.last_activity).toLocaleString('pt-BR')}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
};

// Orders Page (placeholder)
const OrdersPage = () => (
  <div className="p-6" data-testid="admin-orders">
    <h1 className="font-serif text-2xl mb-6">Pedidos</h1>
    <Card className="rounded-none">
      <CardContent className="p-12 text-center text-zinc-500">
        <ShoppingCart className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>Nenhum pedido ainda.</p>
        <p className="text-sm mt-2">Os pedidos aparecerão aqui quando os clientes finalizarem compras.</p>
      </CardContent>
    </Card>
  </div>
);

// Promotions Page (placeholder)
const PromotionsPage = () => (
  <div className="p-6" data-testid="admin-promotions">
    <h1 className="font-serif text-2xl mb-6">Promoções</h1>
    <Card className="rounded-none">
      <CardContent className="p-12 text-center text-zinc-500">
        <Tag className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>Gerencie suas promoções aqui.</p>
        <Button className="mt-4 rounded-none">
          <Plus className="w-4 h-4 mr-2" />
          Criar Promoção
        </Button>
      </CardContent>
    </Card>
  </div>
);

// Settings Page with Payment, Email and Loyalty Settings
const SettingsPage = () => {
  const [settings, setSettings] = useState({
    store_name: '',
    store_email: '',
    whatsapp_number: '',
    mercadopago_enabled: true,
    mercadopago_public_key: '',
    mercadopago_access_token: '',
    cora_enabled: false,
    cora_client_id: '',
    cora_cert_path: '',
    cora_key_path: '',
    default_payment_gateway: 'mercadopago',
    email_provider: 'resend',
    resend_api_key: '',
    smtp_host: '',
    smtp_port: 587,
    smtp_user: '',
    smtp_password: '',
    smtp_use_tls: true,
    sender_email: '',
    sender_name: '',
    loyalty_enabled: true,
    points_per_real: 1,
    points_value: 0.01,
    waha_enabled: false,
    waha_api_url: 'http://localhost:3000',
    waha_session_name: 'default',
    waha_api_key: '',
    whatsapp_notifications_enabled: true
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState('general');
  const [testResult, setTestResult] = useState(null);
  const [wahaStatus, setWahaStatus] = useState(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await adminApi.getSettings();
        setSettings(prev => ({ ...prev, ...res.data }));
      } catch (error) {
        console.error('Error fetching settings:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await adminApi.updateSettings(settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Erro ao salvar configurações');
    } finally {
      setSaving(false);
    }
  };

  const testMercadoPago = async () => {
    setTestResult(null);
    try {
      const res = await adminApi.testMercadoPago();
      setTestResult({ type: 'mercadopago', ...res.data });
    } catch (error) {
      setTestResult({ type: 'mercadopago', status: 'error', message: error.message });
    }
  };

  const testCora = async () => {
    setTestResult(null);
    try {
      const res = await adminApi.testCora();
      setTestResult({ type: 'cora', ...res.data });
    } catch (error) {
      setTestResult({ type: 'cora', status: 'error', message: error.message });
    }
  };

  const testEmail = async () => {
    const email = prompt('Digite um e-mail para teste:');
    if (!email) return;
    setTestResult(null);
    try {
      const res = await adminApi.testEmail(email);
      setTestResult({ type: 'email', ...res.data });
    } catch (error) {
      setTestResult({ type: 'email', status: 'error', message: error.message });
    }
  };

  const checkWahaStatus = async () => {
    try {
      const res = await adminApi.getWhatsAppStatus();
      setWahaStatus(res.data);
    } catch (error) {
      setWahaStatus({ enabled: false, status: 'error', error: error.message });
    }
  };

  const testWhatsApp = async () => {
    const phone = prompt('Digite um número de telefone para teste (com DDD):');
    if (!phone) return;
    setTestResult(null);
    try {
      const res = await adminApi.testWhatsApp(phone, 'Teste de integração WhatsApp - Imports Every Time');
      setTestResult({ type: 'whatsapp', status: 'success', message: 'Mensagem enviada com sucesso!' });
    } catch (error) {
      setTestResult({ type: 'whatsapp', status: 'error', message: error.response?.data?.detail || error.message });
    }
  };

  if (loading) return <div className="p-6">Carregando...</div>;

  const tabs = [
    { id: 'general', label: 'Geral' },
    { id: 'payments', label: 'Pagamentos' },
    { id: 'email', label: 'E-mail' },
    { id: 'loyalty', label: 'Fidelidade' },
    { id: 'whatsapp', label: 'WhatsApp' },
  ];

  return (
    <div className="p-6" data-testid="admin-settings">
      <h1 className="font-serif text-2xl mb-6">Configurações</h1>
      
      {/* Tabs */}
      <div className="flex border-b border-zinc-200 mb-6 overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'border-b-2 border-zinc-900 text-zinc-900'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Test Result */}
      {testResult && (
        <div className={`mb-4 p-4 rounded-none ${
          testResult.status === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
        }`}>
          <p className="font-medium">{testResult.status === 'success' ? '✓ Sucesso' : '✗ Erro'}</p>
          <p className="text-sm">{testResult.message}</p>
        </div>
      )}

      <form onSubmit={handleSave}>
        {/* General Tab */}
        {activeTab === 'general' && (
          <Card className="rounded-none max-w-xl">
            <CardHeader>
              <CardTitle>Informações Gerais</CardTitle>
              <CardDescription>Dados básicos da loja</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-xs uppercase tracking-wider">Nome da Loja</Label>
                <Input
                  value={settings.store_name || ''}
                  onChange={(e) => setSettings({ ...settings, store_name: e.target.value })}
                  className="rounded-none mt-1"
                />
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wider">E-mail da Loja</Label>
                <Input
                  type="email"
                  value={settings.store_email || ''}
                  onChange={(e) => setSettings({ ...settings, store_email: e.target.value })}
                  className="rounded-none mt-1"
                />
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wider">Número WhatsApp</Label>
                <Input
                  value={settings.whatsapp_number || ''}
                  onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
                  className="rounded-none mt-1"
                  placeholder="5563991338936"
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Payments Tab */}
        {activeTab === 'payments' && (
          <div className="space-y-6 max-w-2xl">
            <Card className="rounded-none">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Mercado Pago</span>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settings.mercadopago_enabled}
                      onChange={(e) => setSettings({ ...settings, mercadopago_enabled: e.target.checked })}
                    />
                    <span className="text-sm font-normal">Ativado</span>
                  </label>
                </CardTitle>
                <CardDescription>PIX, Cartão de Crédito e Boleto</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-xs uppercase tracking-wider">Public Key</Label>
                  <Input
                    value={settings.mercadopago_public_key || ''}
                    onChange={(e) => setSettings({ ...settings, mercadopago_public_key: e.target.value })}
                    className="rounded-none mt-1"
                    placeholder="APP_USR-..."
                  />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider">Access Token</Label>
                  <Input
                    type="password"
                    value={settings.mercadopago_access_token || ''}
                    onChange={(e) => setSettings({ ...settings, mercadopago_access_token: e.target.value })}
                    className="rounded-none mt-1"
                    placeholder="APP_USR-..."
                  />
                </div>
                <Button type="button" variant="outline" className="rounded-none" onClick={testMercadoPago}>
                  Testar Conexão
                </Button>
              </CardContent>
            </Card>

            <Card className="rounded-none">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Banco Cora</span>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settings.cora_enabled}
                      onChange={(e) => setSettings({ ...settings, cora_enabled: e.target.checked })}
                    />
                    <span className="text-sm font-normal">Ativado</span>
                  </label>
                </CardTitle>
                <CardDescription>Boleto Bancário</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-xs uppercase tracking-wider">Client ID</Label>
                  <Input
                    value={settings.cora_client_id || ''}
                    onChange={(e) => setSettings({ ...settings, cora_client_id: e.target.value })}
                    className="rounded-none mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider">Caminho do Certificado</Label>
                  <Input
                    value={settings.cora_cert_path || ''}
                    onChange={(e) => setSettings({ ...settings, cora_cert_path: e.target.value })}
                    className="rounded-none mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider">Caminho da Chave</Label>
                  <Input
                    value={settings.cora_key_path || ''}
                    onChange={(e) => setSettings({ ...settings, cora_key_path: e.target.value })}
                    className="rounded-none mt-1"
                  />
                </div>
                <Button type="button" variant="outline" className="rounded-none" onClick={testCora}>
                  Testar Conexão
                </Button>
              </CardContent>
            </Card>

            <Card className="rounded-none">
              <CardHeader>
                <CardTitle>Gateway Padrão</CardTitle>
              </CardHeader>
              <CardContent>
                <Select
                  value={settings.default_payment_gateway || 'mercadopago'}
                  onValueChange={(value) => setSettings({ ...settings, default_payment_gateway: value })}
                >
                  <SelectTrigger className="rounded-none">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mercadopago">Mercado Pago</SelectItem>
                    <SelectItem value="cora">Banco Cora</SelectItem>
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Email Tab */}
        {activeTab === 'email' && (
          <div className="space-y-6 max-w-2xl">
            <Card className="rounded-none">
              <CardHeader>
                <CardTitle>Provedor de E-mail</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Select
                  value={settings.email_provider || 'resend'}
                  onValueChange={(value) => setSettings({ ...settings, email_provider: value })}
                >
                  <SelectTrigger className="rounded-none">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="resend">Resend</SelectItem>
                    <SelectItem value="smtp">SMTP Próprio</SelectItem>
                  </SelectContent>
                </Select>

                {settings.email_provider === 'resend' ? (
                  <div>
                    <Label className="text-xs uppercase tracking-wider">API Key do Resend</Label>
                    <Input
                      type="password"
                      value={settings.resend_api_key || ''}
                      onChange={(e) => setSettings({ ...settings, resend_api_key: e.target.value })}
                      className="rounded-none mt-1"
                    />
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs uppercase tracking-wider">Host</Label>
                        <Input
                          value={settings.smtp_host || ''}
                          onChange={(e) => setSettings({ ...settings, smtp_host: e.target.value })}
                          placeholder="smtp.gmail.com"
                          className="rounded-none mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs uppercase tracking-wider">Porta</Label>
                        <Input
                          type="number"
                          value={settings.smtp_port || 587}
                          onChange={(e) => setSettings({ ...settings, smtp_port: parseInt(e.target.value) })}
                          className="rounded-none mt-1"
                        />
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs uppercase tracking-wider">Usuário</Label>
                      <Input
                        value={settings.smtp_user || ''}
                        onChange={(e) => setSettings({ ...settings, smtp_user: e.target.value })}
                        className="rounded-none mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-xs uppercase tracking-wider">Senha</Label>
                      <Input
                        type="password"
                        value={settings.smtp_password || ''}
                        onChange={(e) => setSettings({ ...settings, smtp_password: e.target.value })}
                        className="rounded-none mt-1"
                      />
                    </div>
                  </>
                )}

                <div className="border-t pt-4 grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs uppercase tracking-wider">E-mail Remetente</Label>
                    <Input
                      value={settings.sender_email || ''}
                      onChange={(e) => setSettings({ ...settings, sender_email: e.target.value })}
                      className="rounded-none mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs uppercase tracking-wider">Nome Remetente</Label>
                    <Input
                      value={settings.sender_name || ''}
                      onChange={(e) => setSettings({ ...settings, sender_name: e.target.value })}
                      className="rounded-none mt-1"
                    />
                  </div>
                </div>
                <Button type="button" variant="outline" className="rounded-none" onClick={testEmail}>
                  Enviar E-mail de Teste
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Loyalty Tab */}
        {activeTab === 'loyalty' && (
          <div className="space-y-6 max-w-2xl">
            <Card className="rounded-none">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Clube de Fidelidade</span>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settings.loyalty_enabled}
                      onChange={(e) => setSettings({ ...settings, loyalty_enabled: e.target.checked })}
                    />
                    <span className="text-sm font-normal">Ativado</span>
                  </label>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs uppercase tracking-wider">Pontos por R$ gasto</Label>
                    <Input
                      type="number"
                      value={settings.points_per_real || 1}
                      onChange={(e) => setSettings({ ...settings, points_per_real: parseInt(e.target.value) })}
                      className="rounded-none mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs uppercase tracking-wider">Valor do Ponto (R$)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={settings.points_value || 0.01}
                      onChange={(e) => setSettings({ ...settings, points_value: parseFloat(e.target.value) })}
                      className="rounded-none mt-1"
                    />
                  </div>
                </div>

                <div className="border-t pt-4 space-y-2">
                  <h4 className="font-medium">Níveis</h4>
                  <div className="flex items-center gap-3 p-2 bg-amber-50 border-l-4 border-amber-600">
                    <span className="text-sm">Bronze: 0 pts • Sem desconto</span>
                  </div>
                  <div className="flex items-center gap-3 p-2 bg-zinc-100 border-l-4 border-zinc-400">
                    <span className="text-sm">Prata: 500 pts • 5% desconto</span>
                  </div>
                  <div className="flex items-center gap-3 p-2 bg-yellow-50 border-l-4 border-yellow-500">
                    <span className="text-sm">Ouro: 2.000 pts • 10% desconto</span>
                  </div>
                  <div className="flex items-center gap-3 p-2 bg-zinc-50 border-l-4 border-zinc-600">
                    <span className="text-sm">Platina: 5.000 pts • 15% desconto</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* WhatsApp Tab */}
        {activeTab === 'whatsapp' && (
          <div className="space-y-6 max-w-2xl">
            <Card className="rounded-none">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Integração WAHA (WhatsApp)</span>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settings.waha_enabled}
                      onChange={(e) => setSettings({ ...settings, waha_enabled: e.target.checked })}
                    />
                    <span className="text-sm font-normal">Ativado</span>
                  </label>
                </CardTitle>
                <CardDescription>
                  Configure a integração com WAHA para enviar notificações via WhatsApp.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-xs uppercase tracking-wider">URL da API WAHA</Label>
                  <Input
                    value={settings.waha_api_url || ''}
                    onChange={(e) => setSettings({ ...settings, waha_api_url: e.target.value })}
                    placeholder="http://seu-servidor-waha:3000"
                    className="rounded-none mt-1"
                  />
                  <p className="text-xs text-zinc-500 mt-1">
                    Endereço do servidor WAHA (ex: http://localhost:3000)
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs uppercase tracking-wider">Nome da Sessão</Label>
                    <Input
                      value={settings.waha_session_name || 'default'}
                      onChange={(e) => setSettings({ ...settings, waha_session_name: e.target.value })}
                      className="rounded-none mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs uppercase tracking-wider">API Key (opcional)</Label>
                    <Input
                      type="password"
                      value={settings.waha_api_key || ''}
                      onChange={(e) => setSettings({ ...settings, waha_api_key: e.target.value })}
                      className="rounded-none mt-1"
                    />
                  </div>
                </div>
                <div>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={settings.whatsapp_notifications_enabled}
                      onChange={(e) => setSettings({ ...settings, whatsapp_notifications_enabled: e.target.checked })}
                    />
                    <span className="text-sm">Enviar notificações automáticas de pedido</span>
                  </label>
                </div>
                <div className="flex gap-2 pt-4 border-t">
                  <Button type="button" variant="outline" className="rounded-none" onClick={checkWahaStatus}>
                    Verificar Status
                  </Button>
                  <Button type="button" variant="outline" className="rounded-none" onClick={testWhatsApp}>
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Enviar Teste
                  </Button>
                </div>
                {wahaStatus && (
                  <div className={`p-3 rounded-none text-sm ${
                    wahaStatus.connected ? 'bg-green-50 text-green-800' : 'bg-yellow-50 text-yellow-800'
                  }`}>
                    <p className="font-medium">
                      {wahaStatus.connected ? '✓ Conectado' : '⚠ Não conectado'}
                    </p>
                    <p>Status: {wahaStatus.status}</p>
                    {wahaStatus.error && <p className="text-red-600">{wahaStatus.error}</p>}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        <div className="mt-6">
          <Button type="submit" className="rounded-none" disabled={saving} data-testid="save-settings">
            {saving ? 'Salvando...' : saved ? '✓ Salvo!' : 'Salvar Configurações'}
          </Button>
        </div>
      </form>
    </div>
  );
};

// Comments Moderation Page
const CommentsPage = () => {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');

  const fetchComments = async () => {
    try {
      const res = await adminApi.getComments({ status: filter });
      setComments(res.data);
    } catch (error) {
      console.error('Error fetching comments:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
  }, [filter]);

  const handleApprove = async (id) => {
    try {
      await adminApi.approveComment(id);
      fetchComments();
    } catch (error) {
      console.error('Error approving comment:', error);
    }
  };

  const handleReject = async (id) => {
    const reason = prompt('Motivo da rejeição (opcional):');
    try {
      await adminApi.rejectComment(id, reason);
      fetchComments();
    } catch (error) {
      console.error('Error rejecting comment:', error);
    }
  };

  if (loading) return <div className="p-6">Carregando...</div>;

  return (
    <div className="p-6" data-testid="admin-comments">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-2xl">Moderação de Comentários</h1>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-40 rounded-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="pending">Pendentes</SelectItem>
            <SelectItem value="approved">Aprovados</SelectItem>
            <SelectItem value="rejected">Rejeitados</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {comments.length === 0 ? (
        <Card className="rounded-none">
          <CardContent className="p-8 text-center text-zinc-500">
            Nenhum comentário {filter === 'pending' ? 'pendente' : filter === 'approved' ? 'aprovado' : 'rejeitado'}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => (
            <Card key={comment.id} className="rounded-none">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-medium">{comment.user?.name || 'Anônimo'}</span>
                      <span className="text-xs text-zinc-500">{comment.user?.email}</span>
                    </div>
                    <p className="text-sm text-zinc-600 mb-2">{comment.content}</p>
                    <div className="flex items-center gap-4 text-xs text-zinc-500">
                      <span>Produto: {comment.perfume?.name || 'N/A'}</span>
                      {comment.rating && <span>Nota: {comment.rating}/5</span>}
                      <span>{new Date(comment.created_at).toLocaleDateString('pt-BR')}</span>
                    </div>
                  </div>
                  {filter === 'pending' && (
                    <div className="flex gap-2 ml-4">
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-none text-green-600 hover:bg-green-50"
                        onClick={() => handleApprove(comment.id)}
                      >
                        <Check className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-none text-red-600 hover:bg-red-50"
                        onClick={() => handleReject(comment.id)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

// Analytics Dashboard Page
const AnalyticsDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('month');

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getAnalyticsDashboard(period);
      setData(res.data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [period]);

  if (loading) return <div className="p-6">Carregando...</div>;

  return (
    <div className="p-6" data-testid="admin-analytics">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-2xl">Analytics Avançado</h1>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-40 rounded-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="today">Hoje</SelectItem>
            <SelectItem value="yesterday">Ontem</SelectItem>
            <SelectItem value="week">Última Semana</SelectItem>
            <SelectItem value="month">Este Mês</SelectItem>
            <SelectItem value="quarter">Trimestre</SelectItem>
            <SelectItem value="year">Este Ano</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {data && (
        <>
          {/* Sales Overview */}
          <div className="grid md:grid-cols-4 gap-4 mb-6">
            <Card className="rounded-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-zinc-500">Receita Total</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  R$ {data.sales?.total_revenue?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || '0,00'}
                </p>
                <p className={`text-xs ${data.sales?.revenue_growth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {data.sales?.revenue_growth >= 0 ? '+' : ''}{data.sales?.revenue_growth}% vs período anterior
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-zinc-500">Total de Pedidos</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{data.sales?.total_orders || 0}</p>
                <p className={`text-xs ${data.sales?.orders_growth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {data.sales?.orders_growth >= 0 ? '+' : ''}{data.sales?.orders_growth}% vs período anterior
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-zinc-500">Ticket Médio</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  R$ {data.sales?.avg_order_value?.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) || '0,00'}
                </p>
              </CardContent>
            </Card>
            <Card className="rounded-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-zinc-500">Taxa de Abandono</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{data.marketing?.abandonment_rate || 0}%</p>
                <p className="text-xs text-zinc-500">
                  {data.marketing?.recovery_rate || 0}% taxa de recuperação
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Customer & Marketing Metrics */}
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <Card className="rounded-none">
              <CardHeader>
                <CardTitle>Clientes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-zinc-500">Novos Clientes</p>
                    <p className="text-xl font-bold">{data.customers?.new_customers || 0}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">Novos Leads</p>
                    <p className="text-xl font-bold">{data.customers?.new_leads || 0}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">Taxa de Conversão</p>
                    <p className="text-xl font-bold">{data.customers?.conversion_rate || 0}%</p>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-zinc-500">Total de Clientes</p>
                    <p className="text-lg font-medium">{data.customers?.total_customers || 0}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">Total de Leads</p>
                    <p className="text-lg font-medium">{data.customers?.total_leads || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-none">
              <CardHeader>
                <CardTitle>Fidelidade</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <p className="text-xs text-zinc-500">Pontos Emitidos</p>
                    <p className="text-xl font-bold text-green-600">+{data.loyalty?.points_earned || 0}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">Pontos Resgatados</p>
                    <p className="text-xl font-bold text-red-600">-{data.loyalty?.points_redeemed || 0}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {['platinum', 'gold', 'silver', 'bronze'].map((level) => (
                    <div key={level} className="flex justify-between items-center">
                      <span className="capitalize text-sm">{level}</span>
                      <span className="font-medium">{data.loyalty?.users_by_level?.[level] || 0} usuários</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Top Products */}
          <Card className="rounded-none mb-6">
            <CardHeader>
              <CardTitle>Top 10 Produtos</CardTitle>
            </CardHeader>
            <CardContent>
              {data.top_products?.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      <TableHead>Produto</TableHead>
                      <TableHead className="text-right">Qtd Vendida</TableHead>
                      <TableHead className="text-right">Receita</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.top_products.map((product, index) => (
                      <TableRow key={product.id || index}>
                        <TableCell className="font-medium">{index + 1}</TableCell>
                        <TableCell>{product.name}</TableCell>
                        <TableCell className="text-right">{product.quantity}</TableCell>
                        <TableCell className="text-right">
                          R$ {product.revenue?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-center text-zinc-500 py-8">Nenhuma venda no período</p>
              )}
            </CardContent>
          </Card>

          {/* Daily Sales Chart (Simple representation) */}
          {data.sales_by_day?.length > 0 && (
            <Card className="rounded-none">
              <CardHeader>
                <CardTitle>Vendas por Dia</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-48 flex items-end gap-1">
                  {data.sales_by_day.map((day, index) => {
                    const maxRevenue = Math.max(...data.sales_by_day.map(d => d.revenue || 0));
                    const height = maxRevenue > 0 ? ((day.revenue || 0) / maxRevenue) * 100 : 0;
                    return (
                      <div key={index} className="flex-1 flex flex-col items-center">
                        <div 
                          className="w-full bg-[#d4af37] rounded-t"
                          style={{ height: `${height}%`, minHeight: day.revenue > 0 ? '4px' : '0' }}
                          title={`R$ ${day.revenue?.toFixed(2)} - ${day.orders} pedidos`}
                        />
                        <span className="text-[8px] text-zinc-400 mt-1 rotate-45 origin-left">
                          {day.date?.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
};

// Abandoned Carts Page
const AbandonedCartsPage = () => {
  const { admin } = useContext(AdminContext);
  const [carts, setCarts] = useState([]);
  const [stats, setStats] = useState(null);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  
  // Filters
  const [filters, setFilters] = useState({
    status: '',
    hasEmail: '',
    hasPhone: '',
    minValue: '',
    maxValue: '',
    productId: ''
  });
  
  // Selection
  const [selectedCarts, setSelectedCarts] = useState(new Set());
  const [selectAll, setSelectAll] = useState(false);
  
  // Action modal
  const [showActionModal, setShowActionModal] = useState(false);
  const [actionType, setActionType] = useState(''); // notify, authorize
  const [selectedCoupon, setSelectedCoupon] = useState('');
  const [notificationType, setNotificationType] = useState('both');
  const [autoAuthorize, setAutoAuthorize] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = {
        status: filters.status || undefined,
        has_email: filters.hasEmail === 'yes' ? true : filters.hasEmail === 'no' ? false : undefined,
        has_phone: filters.hasPhone === 'yes' ? true : filters.hasPhone === 'no' ? false : undefined,
        min_value: filters.minValue || undefined,
        max_value: filters.maxValue || undefined,
        product_id: filters.productId || undefined,
        limit: 100
      };
      
      const [cartsRes, statsRes, couponsRes] = await Promise.all([
        adminApi.getAbandonedCarts(params),
        adminApi.getAbandonmentStats(),
        adminApi.getCoupons()
      ]);
      
      setCarts(cartsRes.data.items || []);
      setTotal(cartsRes.data.total || 0);
      setStats(statsRes.data);
      setCoupons(couponsRes.data || []);
    } catch (error) {
      console.error('Error fetching abandoned carts:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const applyFilters = () => {
    fetchData();
  };

  const clearFilters = () => {
    setFilters({
      status: '',
      hasEmail: '',
      hasPhone: '',
      minValue: '',
      maxValue: '',
      productId: ''
    });
  };

  const toggleSelectCart = (cartId) => {
    const newSelected = new Set(selectedCarts);
    if (newSelected.has(cartId)) {
      newSelected.delete(cartId);
    } else {
      newSelected.add(cartId);
    }
    setSelectedCarts(newSelected);
    setSelectAll(newSelected.size === carts.length);
  };

  const toggleSelectAll = () => {
    if (selectAll) {
      setSelectedCarts(new Set());
    } else {
      setSelectedCarts(new Set(carts.map(c => c.cart_id)));
    }
    setSelectAll(!selectAll);
  };

  const handleBatchAction = async () => {
    if (selectedCarts.size === 0) return;
    
    try {
      const cartIds = Array.from(selectedCarts);
      
      const res = await adminApi.createNotifications({
        cart_ids: cartIds,
        coupon_id: selectedCoupon || null,
        notification_type: notificationType,
        auto_authorize: autoAuthorize
      }, admin?.id);
      
      alert(`${res.data.created} notificações criadas!`);
      setShowActionModal(false);
      setSelectedCarts(new Set());
      setSelectAll(false);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.detail || 'Erro ao criar notificações');
    }
  };

  const sendSingleNotification = async (cartId) => {
    try {
      // First create and authorize
      await adminApi.createNotifications({
        cart_ids: [cartId],
        coupon_id: stats?.settings?.default_coupon_id || null,
        notification_type: 'both',
        auto_authorize: true
      }, admin?.id);
      
      alert('Notificação enviada!');
      fetchData();
    } catch (error) {
      alert(error.response?.data?.detail || 'Erro ao enviar notificação');
    }
  };

  if (loading) return <div className="p-6">Carregando...</div>;

  return (
    <div className="p-6" data-testid="admin-abandoned-carts">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-2xl">Carrinhos Abandonados</h1>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            className="rounded-none"
            onClick={fetchData}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Atualizar
          </Button>
          {selectedCarts.size > 0 && (
            <Button 
              className="rounded-none bg-[#d4af37] text-zinc-900"
              onClick={() => setShowActionModal(true)}
            >
              <Send className="w-4 h-4 mr-2" />
              Notificar ({selectedCarts.size})
            </Button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid md:grid-cols-4 gap-4 mb-6">
          <Card className="rounded-none">
            <CardContent className="pt-4">
              <p className="text-xs text-zinc-500">Total Abandonados</p>
              <p className="text-2xl font-bold">{stats.total_abandoned}</p>
            </CardContent>
          </Card>
          <Card className="rounded-none">
            <CardContent className="pt-4">
              <p className="text-xs text-zinc-500">Não Notificados</p>
              <p className="text-2xl font-bold text-orange-600">{stats.not_notified}</p>
            </CardContent>
          </Card>
          <Card className="rounded-none">
            <CardContent className="pt-4">
              <p className="text-xs text-zinc-500">Notificações Enviadas</p>
              <p className="text-2xl font-bold">{stats.notifications_sent}</p>
            </CardContent>
          </Card>
          <Card className="rounded-none">
            <CardContent className="pt-4">
              <p className="text-xs text-zinc-500">Recuperados</p>
              <p className="text-2xl font-bold text-green-600">{stats.conversions}</p>
              <p className="text-xs text-zinc-500">{stats.recovery_rate}% taxa</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card className="rounded-none mb-6">
        <CardHeader className="py-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-6 gap-4">
            <Select value={filters.status} onValueChange={(v) => setFilters({ ...filters, status: v })}>
              <SelectTrigger className="rounded-none">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="not_notified">Não Notificados</SelectItem>
                <SelectItem value="notified">Notificados</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.hasEmail} onValueChange={(v) => setFilters({ ...filters, hasEmail: v })}>
              <SelectTrigger className="rounded-none">
                <SelectValue placeholder="Email" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Qualquer</SelectItem>
                <SelectItem value="yes">Com Email</SelectItem>
                <SelectItem value="no">Sem Email</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.hasPhone} onValueChange={(v) => setFilters({ ...filters, hasPhone: v })}>
              <SelectTrigger className="rounded-none">
                <SelectValue placeholder="Telefone" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Qualquer</SelectItem>
                <SelectItem value="yes">Com Telefone</SelectItem>
                <SelectItem value="no">Sem Telefone</SelectItem>
              </SelectContent>
            </Select>
            <Input 
              type="number"
              placeholder="Valor Mín."
              value={filters.minValue}
              onChange={(e) => setFilters({ ...filters, minValue: e.target.value })}
              className="rounded-none"
            />
            <Input 
              type="number"
              placeholder="Valor Máx."
              value={filters.maxValue}
              onChange={(e) => setFilters({ ...filters, maxValue: e.target.value })}
              className="rounded-none"
            />
            <div className="flex gap-2">
              <Button variant="outline" className="rounded-none flex-1" onClick={applyFilters}>
                Aplicar
              </Button>
              <Button variant="ghost" className="rounded-none" onClick={clearFilters}>
                Limpar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Settings */}
      <Card className="rounded-none mb-6">
        <CardHeader className="py-3">
          <CardTitle className="text-sm">Configurações de Abandono</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div>
              <span className="text-xs text-zinc-500">Prazo de abandono:</span>
              <span className="ml-2 font-medium">{stats?.settings?.hours_threshold || 48}h</span>
            </div>
            <div>
              <span className="text-xs text-zinc-500">Email:</span>
              <span className={`ml-2 ${stats?.settings?.email_enabled ? 'text-green-600' : 'text-red-600'}`}>
                {stats?.settings?.email_enabled ? 'Ativado' : 'Desativado'}
              </span>
            </div>
            <div>
              <span className="text-xs text-zinc-500">WhatsApp:</span>
              <span className={`ml-2 ${stats?.settings?.whatsapp_enabled ? 'text-green-600' : 'text-red-600'}`}>
                {stats?.settings?.whatsapp_enabled ? 'Ativado' : 'Desativado'}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Carts Table */}
      <Card className="rounded-none">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="p-0 h-auto"
                    onClick={toggleSelectAll}
                  >
                    {selectAll ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                  </Button>
                </TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Contato</TableHead>
                <TableHead>Itens</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Tempo</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {carts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-zinc-500">
                    Nenhum carrinho abandonado encontrado
                  </TableCell>
                </TableRow>
              ) : (
                carts.map((cart) => (
                  <TableRow key={cart.cart_id}>
                    <TableCell>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="p-0 h-auto"
                        onClick={() => toggleSelectCart(cart.cart_id)}
                      >
                        {selectedCarts.has(cart.cart_id) ? (
                          <CheckSquare className="w-4 h-4 text-[#d4af37]" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </Button>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium">{cart.customer_name || 'Anônimo'}</p>
                      <p className="text-xs text-zinc-500 capitalize">{cart.customer_type}</p>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs space-y-0.5">
                        {cart.customer_email && <p>{cart.customer_email}</p>}
                        {cart.customer_phone && <p>{cart.customer_phone}</p>}
                        {!cart.customer_email && !cart.customer_phone && (
                          <p className="text-zinc-400">Sem contato</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{cart.items_count} itens</TableCell>
                    <TableCell className="font-medium">
                      R$ {cart.total?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell>
                      <span className={cart.hours_abandoned > 72 ? 'text-red-600' : ''}>
                        {cart.hours_abandoned}h
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={`px-2 py-0.5 text-xs ${
                        cart.already_notified 
                          ? 'bg-blue-100 text-blue-800' 
                          : 'bg-orange-100 text-orange-800'
                      }`}>
                        {cart.already_notified ? 'Notificado' : 'Pendente'}
                      </span>
                    </TableCell>
                    <TableCell>
                      {!cart.already_notified && (cart.customer_email || cart.customer_phone) && (
                        <Button 
                          size="sm" 
                          variant="ghost"
                          className="h-8"
                          onClick={() => sendSingleNotification(cart.cart_id)}
                        >
                          <Send className="w-3 h-3" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Action Modal */}
      <Dialog open={showActionModal} onOpenChange={setShowActionModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Criar Notificações de Recuperação</DialogTitle>
            <DialogDescription>
              {selectedCarts.size} carrinhos selecionados
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-xs uppercase tracking-wider">Cupom de Desconto (opcional)</Label>
              <Select value={selectedCoupon} onValueChange={setSelectedCoupon}>
                <SelectTrigger className="rounded-none mt-1">
                  <SelectValue placeholder="Selecionar cupom..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Nenhum</SelectItem>
                  {coupons.filter(c => c.is_active).map((coupon) => (
                    <SelectItem key={coupon.id} value={coupon.id}>
                      {coupon.code} ({coupon.discount_type === 'percentage' ? `${coupon.discount_value}%` : `R$ ${coupon.discount_value}`})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Tipo de Notificação</Label>
              <Select value={notificationType} onValueChange={setNotificationType}>
                <SelectTrigger className="rounded-none mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="both">Email + WhatsApp</SelectItem>
                  <SelectItem value="email">Apenas Email</SelectItem>
                  <SelectItem value="whatsapp">Apenas WhatsApp</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  checked={autoAuthorize}
                  onChange={(e) => setAutoAuthorize(e.target.checked)}
                />
                <span className="text-sm">Autorizar e enviar imediatamente</span>
              </label>
            </div>
            <Button 
              className="w-full rounded-none bg-[#d4af37] text-zinc-900"
              onClick={handleBatchAction}
            >
              {autoAuthorize ? 'Enviar Notificações' : 'Criar para Autorização'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Coupons Management Page
const CouponsPage = () => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    description: '',
    discount_type: 'percentage',
    discount_value: 10,
    min_purchase: 0,
    max_uses: null,
    max_uses_per_user: 1,
    valid_until: ''
  });

  const fetchCoupons = async () => {
    try {
      const res = await adminApi.getCoupons();
      setCoupons(res.data);
    } catch (error) {
      console.error('Error fetching coupons:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const handleCreate = async () => {
    try {
      await adminApi.createCoupon({
        ...newCoupon,
        valid_until: newCoupon.valid_until ? new Date(newCoupon.valid_until).toISOString() : null,
        max_uses: newCoupon.max_uses || null
      });
      setShowCreate(false);
      setNewCoupon({
        code: '',
        description: '',
        discount_type: 'percentage',
        discount_value: 10,
        min_purchase: 0,
        max_uses: null,
        max_uses_per_user: 1,
        valid_until: ''
      });
      fetchCoupons();
    } catch (error) {
      alert(error.response?.data?.detail || 'Erro ao criar cupom');
    }
  };

  const handleToggle = async (couponId) => {
    try {
      await adminApi.toggleCoupon(couponId);
      fetchCoupons();
    } catch (error) {
      console.error('Error toggling coupon:', error);
    }
  };

  const handleDelete = async (couponId) => {
    if (!confirm('Tem certeza que deseja excluir este cupom?')) return;
    try {
      await adminApi.deleteCoupon(couponId);
      fetchCoupons();
    } catch (error) {
      console.error('Error deleting coupon:', error);
    }
  };

  if (loading) return <div className="p-6">Carregando...</div>;

  return (
    <div className="p-6" data-testid="admin-coupons">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-2xl">Cupons de Desconto</h1>
        <Button className="rounded-none" onClick={() => setShowCreate(true)} data-testid="create-coupon-btn">
          <Plus className="w-4 h-4 mr-2" />
          Novo Cupom
        </Button>
      </div>

      {/* Create Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Criar Novo Cupom</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-xs uppercase tracking-wider">Código</Label>
              <Input
                value={newCoupon.code}
                onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                placeholder="DESCONTO10"
                className="rounded-none mt-1"
                data-testid="coupon-code-input"
              />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Descrição</Label>
              <Input
                value={newCoupon.description}
                onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
                placeholder="10% de desconto"
                className="rounded-none mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs uppercase tracking-wider">Tipo</Label>
                <Select
                  value={newCoupon.discount_type}
                  onValueChange={(value) => setNewCoupon({ ...newCoupon, discount_type: value })}
                >
                  <SelectTrigger className="rounded-none mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Porcentagem (%)</SelectItem>
                    <SelectItem value="fixed">Valor Fixo (R$)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wider">Valor</Label>
                <Input
                  type="number"
                  value={newCoupon.discount_value}
                  onChange={(e) => setNewCoupon({ ...newCoupon, discount_value: parseFloat(e.target.value) })}
                  className="rounded-none mt-1"
                  data-testid="coupon-value-input"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs uppercase tracking-wider">Compra Mínima</Label>
                <Input
                  type="number"
                  value={newCoupon.min_purchase}
                  onChange={(e) => setNewCoupon({ ...newCoupon, min_purchase: parseFloat(e.target.value) })}
                  className="rounded-none mt-1"
                />
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wider">Uso Máx/Usuário</Label>
                <Input
                  type="number"
                  value={newCoupon.max_uses_per_user}
                  onChange={(e) => setNewCoupon({ ...newCoupon, max_uses_per_user: parseInt(e.target.value) })}
                  className="rounded-none mt-1"
                />
              </div>
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Válido Até</Label>
              <Input
                type="datetime-local"
                value={newCoupon.valid_until}
                onChange={(e) => setNewCoupon({ ...newCoupon, valid_until: e.target.value })}
                className="rounded-none mt-1"
              />
            </div>
            <Button className="w-full rounded-none" onClick={handleCreate} data-testid="submit-coupon-btn">
              Criar Cupom
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Coupons List */}
      <Card className="rounded-none">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Desconto</TableHead>
                <TableHead>Compra Mín.</TableHead>
                <TableHead>Usos</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Validade</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {coupons.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-zinc-500">
                    Nenhum cupom cadastrado
                  </TableCell>
                </TableRow>
              ) : (
                coupons.map((coupon) => (
                  <TableRow key={coupon.id}>
                    <TableCell className="font-mono font-medium">{coupon.code}</TableCell>
                    <TableCell>
                      {coupon.discount_type === 'percentage'
                        ? `${coupon.discount_value}%`
                        : `R$ ${coupon.discount_value.toFixed(2)}`}
                    </TableCell>
                    <TableCell>R$ {coupon.min_purchase?.toFixed(2) || '0.00'}</TableCell>
                    <TableCell>
                      {coupon.used_count}/{coupon.max_uses || '∞'}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`px-2 py-1 text-xs ${
                          coupon.is_active ? 'bg-green-100 text-green-800' : 'bg-zinc-100 text-zinc-600'
                        }`}
                      >
                        {coupon.is_active ? 'Ativo' : 'Inativo'}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-zinc-500">
                      {coupon.valid_until
                        ? new Date(coupon.valid_until).toLocaleDateString('pt-BR')
                        : 'Sem limite'}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          onClick={() => handleToggle(coupon.id)}
                        >
                          {coupon.is_active ? <X className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-red-600"
                          onClick={() => handleDelete(coupon.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

// Sales Reports Page
const ReportsPage = () => {
  const [salesReport, setSalesReport] = useState(null);
  const [leadsReport, setLeadsReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('month');

  const fetchReports = async () => {
    setLoading(true);
    try {
      const [salesRes, leadsRes] = await Promise.all([
        adminApi.getSalesReport({ period }),
        adminApi.getLeadsReport({ period })
      ]);
      setSalesReport(salesRes.data);
      setLeadsReport(leadsRes.data);
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [period]);

  if (loading) return <div className="p-6">Carregando...</div>;

  return (
    <div className="p-6" data-testid="admin-reports">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-2xl">Relatórios</h1>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-40 rounded-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="day">Hoje</SelectItem>
            <SelectItem value="week">Última Semana</SelectItem>
            <SelectItem value="month">Este Mês</SelectItem>
            <SelectItem value="year">Este Ano</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Sales Summary */}
      {salesReport && (
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <Card className="rounded-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-zinc-500">Total de Pedidos</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{salesReport.summary.total_orders}</p>
            </CardContent>
          </Card>
          <Card className="rounded-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-zinc-500">Receita Total</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">
                R$ {salesReport.summary.total_revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </CardContent>
          </Card>
          <Card className="rounded-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-zinc-500">Ticket Médio</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">
                R$ {salesReport.summary.avg_order_value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Leads Summary */}
      {leadsReport && (
        <Card className="rounded-none mb-6">
          <CardHeader>
            <CardTitle>Leads</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-zinc-500">Total de Leads</p>
                <p className="text-2xl font-bold">{leadsReport.summary.total_leads}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-500">Inscritos na Newsletter</p>
                <p className="text-2xl font-bold">{leadsReport.summary.subscribed}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-500">Taxa de Conversão</p>
                <p className="text-2xl font-bold">{leadsReport.summary.conversion_rate}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top Products */}
      {salesReport?.top_products && salesReport.top_products.length > 0 && (
        <Card className="rounded-none mb-6">
          <CardHeader>
            <CardTitle>Produtos Mais Vendidos</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produto</TableHead>
                  <TableHead className="text-right">Qtd</TableHead>
                  <TableHead className="text-right">Receita</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {salesReport.top_products.map((product, index) => (
                  <TableRow key={product.id || index}>
                    <TableCell>{product.name}</TableCell>
                    <TableCell className="text-right">{product.quantity}</TableCell>
                    <TableCell className="text-right">
                      R$ {product.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Payment Methods */}
      {salesReport?.by_payment_method && salesReport.by_payment_method.length > 0 && (
        <Card className="rounded-none">
          <CardHeader>
            <CardTitle>Vendas por Forma de Pagamento</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {salesReport.by_payment_method.map((pm) => (
                <div key={pm.method} className="flex justify-between items-center p-3 bg-zinc-50">
                  <span className="capitalize">{pm.method || 'Pendente'}</span>
                  <div className="text-right">
                    <p className="font-medium">{pm.count} pedidos</p>
                    <p className="text-sm text-zinc-500">
                      R$ {pm.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

// Email Campaigns Page
const CampaignsPage = () => {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newCampaign, setNewCampaign] = useState({
    name: '',
    subject: '',
    html_content: '',
    target_audience: 'all'
  });
  const [sending, setSending] = useState(null);

  const fetchCampaigns = async () => {
    try {
      const res = await adminApi.getCampaigns();
      setCampaigns(res.data);
    } catch (error) {
      console.error('Error fetching campaigns:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createCampaign(newCampaign);
      setShowCreate(false);
      setNewCampaign({ name: '', subject: '', html_content: '', target_audience: 'all' });
      fetchCampaigns();
    } catch (error) {
      console.error('Error creating campaign:', error);
      alert('Erro ao criar campanha');
    }
  };

  const handleSend = async (id) => {
    if (!window.confirm('Deseja realmente enviar esta campanha?')) return;
    
    setSending(id);
    try {
      const res = await adminApi.sendCampaign(id);
      alert(`Campanha enviada! ${res.data.total_sent} emails enviados.`);
      fetchCampaigns();
    } catch (error) {
      console.error('Error sending campaign:', error);
      alert(error.response?.data?.detail || 'Erro ao enviar campanha');
    } finally {
      setSending(null);
    }
  };

  if (loading) return <div className="p-6">Carregando...</div>;

  return (
    <div className="p-6" data-testid="admin-campaigns">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-2xl">Campanhas de Email</h1>
        <Button className="rounded-none" onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Nova Campanha
        </Button>
      </div>

      {/* Create Campaign Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Nova Campanha</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <Label className="text-xs uppercase tracking-wider">Nome da Campanha</Label>
              <Input
                value={newCampaign.name}
                onChange={(e) => setNewCampaign({ ...newCampaign, name: e.target.value })}
                className="rounded-none mt-1"
                required
              />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Assunto do Email</Label>
              <Input
                value={newCampaign.subject}
                onChange={(e) => setNewCampaign({ ...newCampaign, subject: e.target.value })}
                className="rounded-none mt-1"
                required
              />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Público Alvo</Label>
              <Select
                value={newCampaign.target_audience}
                onValueChange={(value) => setNewCampaign({ ...newCampaign, target_audience: value })}
              >
                <SelectTrigger className="rounded-none mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos (Newsletter + Clientes)</SelectItem>
                  <SelectItem value="newsletter">Apenas Newsletter</SelectItem>
                  <SelectItem value="customers">Apenas Clientes</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Conteúdo HTML</Label>
              <Textarea
                value={newCampaign.html_content}
                onChange={(e) => setNewCampaign({ ...newCampaign, html_content: e.target.value })}
                className="rounded-none mt-1 min-h-[200px] font-mono text-sm"
                placeholder="<h1>Título</h1><p>Conteúdo do email...</p>"
                required
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" className="rounded-none">Criar Campanha</Button>
              <Button type="button" variant="outline" className="rounded-none" onClick={() => setShowCreate(false)}>
                Cancelar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Campaigns List */}
      {campaigns.length === 0 ? (
        <Card className="rounded-none">
          <CardContent className="p-8 text-center text-zinc-500">
            Nenhuma campanha criada ainda
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {campaigns.map((campaign) => (
            <Card key={campaign.id} className="rounded-none">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">{campaign.name}</h3>
                    <p className="text-sm text-zinc-500">{campaign.subject}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-zinc-500">
                      <span className={`px-2 py-1 rounded-none ${
                        campaign.status === 'sent' ? 'bg-green-100 text-green-800' :
                        campaign.status === 'draft' ? 'bg-zinc-100 text-zinc-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {campaign.status === 'sent' ? 'Enviada' : campaign.status === 'draft' ? 'Rascunho' : 'Agendada'}
                      </span>
                      {campaign.status === 'sent' && (
                        <>
                          <span>Enviados: {campaign.total_sent}</span>
                          <span>Abertos: {campaign.total_opened}</span>
                        </>
                      )}
                      <span>{new Date(campaign.created_at).toLocaleDateString('pt-BR')}</span>
                    </div>
                  </div>
                  {campaign.status === 'draft' && (
                    <Button
                      className="rounded-none"
                      onClick={() => handleSend(campaign.id)}
                      disabled={sending === campaign.id}
                    >
                      {sending === campaign.id ? (
                        'Enviando...'
                      ) : (
                        <>
                          <Send className="w-4 h-4 mr-2" />
                          Enviar
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

// Loyalty Management Page
const LoyaltyPage = () => {
  const [levels, setLevels] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingLevel, setEditingLevel] = useState(null);
  const [showAddPoints, setShowAddPoints] = useState(null);
  const [pointsToAdd, setPointsToAdd] = useState('');
  const [pointsReason, setPointsReason] = useState('Bonus manual pelo admin');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [levelsRes, usersRes, statsRes] = await Promise.all([
        adminApi.getLoyaltyLevels(),
        adminApi.getUsers({ limit: 50 }),
        adminApi.getStats()
      ]);
      setLevels(levelsRes.data || []);
      setUsers(usersRes.data || []);
      setStats(statsRes.data);
    } catch (error) {
      console.error('Error fetching loyalty data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpdateLevel = async (levelId, data) => {
    try {
      await adminApi.updateLoyaltyLevel(levelId, data);
      setEditingLevel(null);
      fetchData();
    } catch (error) {
      alert('Erro ao atualizar nivel');
    }
  };

  const handleAddPoints = async (userId) => {
    if (!pointsToAdd || isNaN(parseInt(pointsToAdd))) {
      alert('Digite um valor valido');
      return;
    }
    
    try {
      await adminApi.addUserPoints(userId, parseInt(pointsToAdd), pointsReason);
      alert('Pontos adicionados com sucesso!');
      setShowAddPoints(null);
      setPointsToAdd('');
      fetchData();
    } catch (error) {
      alert('Erro ao adicionar pontos');
    }
  };

  const getLevelColor = (level) => {
    const colors = {
      bronze: 'bg-amber-100 text-amber-800 border-amber-300',
      silver: 'bg-zinc-200 text-zinc-800 border-zinc-400',
      gold: 'bg-yellow-100 text-yellow-800 border-yellow-400',
      platinum: 'bg-zinc-800 text-white border-zinc-600'
    };
    return colors[level] || 'bg-zinc-100 text-zinc-800';
  };

  if (loading) return <div className="p-6">Carregando...</div>;

  return (
    <div className="p-6" data-testid="admin-loyalty">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-serif text-2xl">Programa de Fidelidade</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Gerencie niveis, pontos e beneficios dos clientes
          </p>
        </div>
        <Button variant="outline" className="rounded-none" onClick={fetchData}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Atualizar
        </Button>
      </div>

      {/* Stats */}
      <div className="grid md:grid-cols-4 gap-4 mb-6">
        {['platinum', 'gold', 'silver', 'bronze'].map((level) => (
          <Card key={level} className={`rounded-none border-l-4 ${
            level === 'platinum' ? 'border-l-zinc-800' :
            level === 'gold' ? 'border-l-yellow-500' :
            level === 'silver' ? 'border-l-zinc-400' :
            'border-l-amber-500'
          }`}>
            <CardContent className="pt-4">
              <p className="text-xs text-zinc-500 capitalize">{level}</p>
              <p className="text-2xl font-bold">
                {stats?.loyalty_distribution?.[level] || 0}
              </p>
              <p className="text-xs text-zinc-400">usuarios</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Levels Configuration */}
      <Card className="rounded-none mb-6">
        <CardHeader>
          <CardTitle>Configuracao dos Niveis</CardTitle>
          <CardDescription>Defina os requisitos e beneficios de cada nivel</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {levels.sort((a, b) => a.min_points - b.min_points).map((level) => (
              <div 
                key={level.id} 
                className={`p-4 border rounded ${getLevelColor(level.name)}`}
              >
                {editingLevel === level.id ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label className="text-xs">Pontos Minimos</Label>
                        <Input
                          type="number"
                          defaultValue={level.min_points}
                          className="rounded-none mt-1 bg-white"
                          id={`min-${level.id}`}
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Desconto (%)</Label>
                        <Input
                          type="number"
                          step="0.1"
                          defaultValue={level.discount_percentage}
                          className="rounded-none mt-1 bg-white"
                          id={`discount-${level.id}`}
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Multiplicador de Pontos</Label>
                        <Input
                          type="number"
                          step="0.1"
                          defaultValue={level.points_multiplier}
                          className="rounded-none mt-1 bg-white"
                          id={`mult-${level.id}`}
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        className="rounded-none"
                        onClick={() => {
                          const min = document.getElementById(`min-${level.id}`).value;
                          const discount = document.getElementById(`discount-${level.id}`).value;
                          const mult = document.getElementById(`mult-${level.id}`).value;
                          handleUpdateLevel(level.id, {
                            name: level.name,
                            min_points: parseInt(min),
                            discount_percentage: parseFloat(discount),
                            points_multiplier: parseFloat(mult),
                            benefits: level.benefits
                          });
                        }}
                      >
                        Salvar
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="rounded-none"
                        onClick={() => setEditingLevel(null)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium capitalize text-lg">{level.name}</h3>
                      <p className="text-sm opacity-75">
                        A partir de {level.min_points.toLocaleString()} pontos
                      </p>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-center">
                        <p className="text-2xl font-bold">{level.discount_percentage}%</p>
                        <p className="text-xs opacity-75">desconto</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold">{level.points_multiplier}x</p>
                        <p className="text-xs opacity-75">pontos</p>
                      </div>
                      <Button 
                        size="sm" 
                        variant="ghost"
                        onClick={() => setEditingLevel(level.id)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Users with Loyalty Points */}
      <Card className="rounded-none">
        <CardHeader>
          <CardTitle>Clientes e Pontos</CardTitle>
          <CardDescription>Gerencie os pontos dos clientes</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Nivel</TableHead>
                <TableHead className="text-right">Pontos</TableHead>
                <TableHead className="text-right">Total Gasto</TableHead>
                <TableHead className="w-24">Acoes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-zinc-500">
                    Nenhum cliente cadastrado
                  </TableCell>
                </TableRow>
              ) : (
                users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell className="text-zinc-500">{user.email}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 text-xs rounded capitalize ${getLevelColor(user.loyalty_level)}`}>
                        {user.loyalty_level}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {(user.loyalty_points || 0).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right text-zinc-500">
                      R$ {(user.total_spent || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell>
                      <Button 
                        size="sm" 
                        variant="ghost"
                        className="h-8"
                        onClick={() => setShowAddPoints(user.id)}
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add Points Dialog */}
      <Dialog open={!!showAddPoints} onOpenChange={() => setShowAddPoints(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Adicionar Pontos</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-xs uppercase tracking-wider">Quantidade de Pontos</Label>
              <Input
                type="number"
                value={pointsToAdd}
                onChange={(e) => setPointsToAdd(e.target.value)}
                className="rounded-none mt-1"
                placeholder="Ex: 100"
              />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Motivo</Label>
              <Input
                value={pointsReason}
                onChange={(e) => setPointsReason(e.target.value)}
                className="rounded-none mt-1"
                placeholder="Ex: Bonus de aniversario"
              />
            </div>
            <Button 
              className="w-full rounded-none"
              onClick={() => handleAddPoints(showAddPoints)}
            >
              Adicionar Pontos
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Main Admin Page Component
export const AdminPage = () => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (token) {
      // Validate token by trying to get dashboard stats
      adminApi.getStats()
        .then(() => {
          // Token is valid, decode it to get admin info
          const payload = JSON.parse(atob(token.split('.')[1]));
          setAdmin({ email: payload.email, role: payload.role });
        })
        .catch(() => {
          localStorage.removeItem('admin_token');
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }

  if (!admin) {
    return <AdminLogin onLogin={setAdmin} />;
  }

  return (
    <AdminContext.Provider value={{ admin }}>
      <div className="min-h-screen flex bg-zinc-50">
        {/* Desktop Sidebar */}
        <aside className="hidden md:block">
          <Sidebar admin={admin} onLogout={() => setAdmin(null)} />
        </aside>

        {/* Mobile Header */}
        <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-zinc-900 text-white">
          <div className="flex items-center justify-between p-4">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="sm" className="text-white">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 w-64">
                <Sidebar admin={admin} onLogout={() => setAdmin(null)} isMobile />
              </SheetContent>
            </Sheet>
            <span className="font-serif">ADMIN</span>
            <div className="w-8" />
          </div>
        </div>

        {/* Main Content */}
        <main className="flex-1 md:pt-0 pt-14 overflow-x-hidden">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="analytics" element={<AnalyticsDashboard />} />
            <Route path="produtos" element={<ProductsPage />} />
            <Route path="leads" element={<LeadsPage />} />
            <Route path="pedidos" element={<OrdersPage />} />
            <Route path="promocoes" element={<PromotionsPage />} />
            <Route path="cupons" element={<CouponsPage />} />
            <Route path="abandonados" element={<AbandonedCartsPage admin={admin} />} />
            <Route path="comentarios" element={<CommentsPage />} />
            <Route path="campanhas" element={<CampaignsPageNew />} />
            <Route path="relatorios" element={<ReportsPageNew />} />
            <Route path="fidelidade" element={<LoyaltyPage />} />
            <Route path="configuracoes" element={<SettingsPage />} />
          </Routes>
        </main>
      </div>
    </AdminContext.Provider>
  );
};

export default AdminPage;
