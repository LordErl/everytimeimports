import React, { useState, useEffect, useContext } from 'react';
import { adminApi } from '../../../lib/api';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { 
  RefreshCw, 
  Send, 
  Filter, 
  CheckSquare, 
  Square,
  Eye,
  Mail,
  MessageCircle,
  Settings,
  ShoppingBag,
  Clock,
  User,
  AlertCircle
} from 'lucide-react';

const AbandonedCartsPage = ({ admin }) => {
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
  const [selectedCoupon, setSelectedCoupon] = useState('');
  const [notificationType, setNotificationType] = useState('both');
  const [autoAuthorize, setAutoAuthorize] = useState(false);
  
  // Settings modal
  const [showSettings, setShowSettings] = useState(false);
  const [settingsForm, setSettingsForm] = useState({
    hours: 48,
    emailEnabled: true,
    whatsappEnabled: true,
    defaultCouponId: ''
  });
  
  // Cart detail modal
  const [selectedCart, setSelectedCart] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = {
        status: filters.status === 'all' ? undefined : filters.status || undefined,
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
      
      // Update settings form
      if (statsRes.data?.settings) {
        setSettingsForm({
          hours: statsRes.data.settings.hours_threshold || 48,
          emailEnabled: statsRes.data.settings.email_enabled !== false,
          whatsappEnabled: statsRes.data.settings.whatsapp_enabled !== false,
          defaultCouponId: statsRes.data.settings.default_coupon_id || ''
        });
      }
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
      setSelectedCarts(new Set(carts.filter(c => !c.already_notified && (c.customer_email || c.customer_phone)).map(c => c.cart_id)));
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
      
      alert(`${res.data.created} notificacoes criadas!`);
      setShowActionModal(false);
      setSelectedCarts(new Set());
      setSelectAll(false);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.detail || 'Erro ao criar notificacoes');
    }
  };

  const sendSingleNotification = async (cartId) => {
    if (!confirm('Enviar notificacao de recuperacao para este carrinho?')) return;
    
    try {
      await adminApi.createNotifications({
        cart_ids: [cartId],
        coupon_id: stats?.settings?.default_coupon_id || null,
        notification_type: 'both',
        auto_authorize: true
      }, admin?.id);
      
      alert('Notificacao enviada!');
      fetchData();
    } catch (error) {
      alert(error.response?.data?.detail || 'Erro ao enviar notificacao');
    }
  };

  const saveSettings = async () => {
    try {
      await adminApi.updateAbandonmentSettings({
        hours: settingsForm.hours,
        email_enabled: settingsForm.emailEnabled,
        whatsapp_enabled: settingsForm.whatsappEnabled,
        default_coupon_id: settingsForm.defaultCouponId || null
      });
      alert('Configuracoes salvas!');
      setShowSettings(false);
      fetchData();
    } catch (error) {
      alert('Erro ao salvar configuracoes');
    }
  };

  const formatCurrency = (value) => {
    return `R$ ${(value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
  };

  if (loading) return <div className="p-6">Carregando...</div>;

  return (
    <div className="p-6" data-testid="admin-abandoned-carts">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-serif text-2xl">Carrinhos Abandonados</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Recupere vendas perdidas com notificacoes automaticas
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            className="rounded-none"
            onClick={() => setShowSettings(true)}
          >
            <Settings className="w-4 h-4 mr-2" />
            Configurar
          </Button>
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
              className="rounded-none bg-[#d4af37] text-zinc-900 hover:bg-[#c4a030]"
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
        <div className="grid md:grid-cols-5 gap-4 mb-6">
          <Card className="rounded-none border-l-4 border-l-orange-500">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-1">
                <ShoppingBag className="w-4 h-4 text-orange-500" />
                <p className="text-xs text-zinc-500">Total Abandonados</p>
              </div>
              <p className="text-2xl font-bold">{stats.total_abandoned}</p>
            </CardContent>
          </Card>
          <Card className="rounded-none border-l-4 border-l-red-500">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-1">
                <AlertCircle className="w-4 h-4 text-red-500" />
                <p className="text-xs text-zinc-500">Nao Notificados</p>
              </div>
              <p className="text-2xl font-bold text-red-600">{stats.not_notified}</p>
            </CardContent>
          </Card>
          <Card className="rounded-none border-l-4 border-l-blue-500">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-1">
                <Mail className="w-4 h-4 text-blue-500" />
                <p className="text-xs text-zinc-500">Ja Notificados</p>
              </div>
              <p className="text-2xl font-bold text-blue-600">{stats.notified}</p>
            </CardContent>
          </Card>
          <Card className="rounded-none border-l-4 border-l-purple-500">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-1">
                <Send className="w-4 h-4 text-purple-500" />
                <p className="text-xs text-zinc-500">Notificacoes Enviadas</p>
              </div>
              <p className="text-2xl font-bold text-purple-600">{stats.notifications_sent}</p>
            </CardContent>
          </Card>
          <Card className="rounded-none border-l-4 border-l-green-500">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-1">
                <CheckSquare className="w-4 h-4 text-green-500" />
                <p className="text-xs text-zinc-500">Recuperados</p>
              </div>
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
                <SelectItem value="not_notified">Nao Notificados</SelectItem>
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
              placeholder="Valor Min."
              value={filters.minValue}
              onChange={(e) => setFilters({ ...filters, minValue: e.target.value })}
              className="rounded-none"
            />
            <Input 
              type="number"
              placeholder="Valor Max."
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

      {/* Current Settings */}
      <Card className="rounded-none mb-6 bg-zinc-50">
        <CardContent className="py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6 text-sm">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-zinc-400" />
                <span className="text-zinc-500">Prazo:</span>
                <span className="font-medium">{stats?.settings?.hours_threshold || 48}h</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-zinc-400" />
                <span className={stats?.settings?.email_enabled ? 'text-green-600' : 'text-red-600'}>
                  Email {stats?.settings?.email_enabled ? 'Ativo' : 'Inativo'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-zinc-400" />
                <span className={stats?.settings?.whatsapp_enabled ? 'text-green-600' : 'text-red-600'}>
                  WhatsApp {stats?.settings?.whatsapp_enabled ? 'Ativo' : 'Inativo'}
                </span>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-xs"
              onClick={() => setShowSettings(true)}
            >
              Editar
            </Button>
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
                    {selectAll ? <CheckSquare className="w-4 h-4 text-[#d4af37]" /> : <Square className="w-4 h-4" />}
                  </Button>
                </TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Contato</TableHead>
                <TableHead>Itens</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Tempo</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24">Acoes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {carts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-zinc-500">
                    <ShoppingBag className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>Nenhum carrinho abandonado encontrado</p>
                    <p className="text-xs mt-1">Carrinhos inativos por mais de {stats?.settings?.hours_threshold || 48}h aparecerao aqui</p>
                  </TableCell>
                </TableRow>
              ) : (
                carts.map((cart) => (
                  <TableRow key={cart.cart_id} className="hover:bg-zinc-50">
                    <TableCell>
                      {!cart.already_notified && (cart.customer_email || cart.customer_phone) && (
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
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          cart.customer_type === 'registered' ? 'bg-blue-100' : 
                          cart.customer_type === 'lead' ? 'bg-green-100' : 'bg-zinc-100'
                        }`}>
                          <User className={`w-4 h-4 ${
                            cart.customer_type === 'registered' ? 'text-blue-600' : 
                            cart.customer_type === 'lead' ? 'text-green-600' : 'text-zinc-400'
                          }`} />
                        </div>
                        <div>
                          <p className="font-medium">{cart.customer_name || 'Anonimo'}</p>
                          <p className="text-xs text-zinc-500 capitalize">{cart.customer_type}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs space-y-0.5">
                        {cart.customer_email && (
                          <p className="flex items-center gap-1">
                            <Mail className="w-3 h-3 text-zinc-400" />
                            {cart.customer_email}
                          </p>
                        )}
                        {cart.customer_phone && (
                          <p className="flex items-center gap-1">
                            <MessageCircle className="w-3 h-3 text-zinc-400" />
                            {cart.customer_phone}
                          </p>
                        )}
                        {!cart.customer_email && !cart.customer_phone && (
                          <p className="text-zinc-400 italic">Sem contato</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <button 
                        className="text-sm hover:underline text-left"
                        onClick={() => setSelectedCart(cart)}
                      >
                        {cart.items_count} {cart.items_count === 1 ? 'item' : 'itens'}
                      </button>
                    </TableCell>
                    <TableCell className="font-medium text-emerald-600">
                      {formatCurrency(cart.total)}
                    </TableCell>
                    <TableCell>
                      <span className={`flex items-center gap-1 ${
                        cart.hours_abandoned > 72 ? 'text-red-600' : 
                        cart.hours_abandoned > 48 ? 'text-orange-600' : 'text-zinc-600'
                      }`}>
                        <Clock className="w-3 h-3" />
                        {cart.hours_abandoned}h
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 text-xs rounded ${
                        cart.already_notified 
                          ? 'bg-blue-100 text-blue-800' 
                          : 'bg-orange-100 text-orange-800'
                      }`}>
                        {cart.already_notified ? 'Notificado' : 'Pendente'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button 
                          size="sm" 
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          onClick={() => setSelectedCart(cart)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        {!cart.already_notified && (cart.customer_email || cart.customer_phone) && (
                          <Button 
                            size="sm" 
                            variant="ghost"
                            className="h-8 w-8 p-0 text-[#d4af37] hover:text-[#c4a030]"
                            onClick={() => sendSingleNotification(cart.cart_id)}
                          >
                            <Send className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Batch Action Modal */}
      <Dialog open={showActionModal} onOpenChange={setShowActionModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Criar Notificacoes de Recuperacao</DialogTitle>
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
              <Label className="text-xs uppercase tracking-wider">Tipo de Notificacao</Label>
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
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={autoAuthorize}
                  onChange={(e) => setAutoAuthorize(e.target.checked)}
                  className="rounded"
                />
                <span className="text-sm">Autorizar e enviar imediatamente</span>
              </label>
            </div>
            <Button 
              className="w-full rounded-none bg-[#d4af37] text-zinc-900 hover:bg-[#c4a030]"
              onClick={handleBatchAction}
            >
              {autoAuthorize ? 'Enviar Notificacoes' : 'Criar para Autorizacao'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Settings Modal */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Configuracoes de Abandono</DialogTitle>
            <DialogDescription>
              Configure o comportamento do sistema de recuperacao de carrinhos
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-xs uppercase tracking-wider">Prazo de Abandono (horas)</Label>
              <Input 
                type="number"
                value={settingsForm.hours}
                onChange={(e) => setSettingsForm({ ...settingsForm, hours: parseInt(e.target.value) || 48 })}
                className="rounded-none mt-1"
                min={1}
              />
              <p className="text-xs text-zinc-500 mt-1">
                Carrinhos inativos por mais de {settingsForm.hours}h serao considerados abandonados
              </p>
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wider">Canais de Notificacao</Label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={settingsForm.emailEnabled}
                  onChange={(e) => setSettingsForm({ ...settingsForm, emailEnabled: e.target.checked })}
                  className="rounded"
                />
                <Mail className="w-4 h-4" />
                <span className="text-sm">Email</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={settingsForm.whatsappEnabled}
                  onChange={(e) => setSettingsForm({ ...settingsForm, whatsappEnabled: e.target.checked })}
                  className="rounded"
                />
                <MessageCircle className="w-4 h-4" />
                <span className="text-sm">WhatsApp</span>
              </label>
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider">Cupom Padrao</Label>
              <Select value={settingsForm.defaultCouponId} onValueChange={(v) => setSettingsForm({ ...settingsForm, defaultCouponId: v })}>
                <SelectTrigger className="rounded-none mt-1">
                  <SelectValue placeholder="Nenhum cupom padrao" />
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
              <p className="text-xs text-zinc-500 mt-1">
                Cupom enviado automaticamente nas notificacoes de recuperacao
              </p>
            </div>
            <Button 
              className="w-full rounded-none"
              onClick={saveSettings}
            >
              Salvar Configuracoes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Cart Detail Modal */}
      <Dialog open={!!selectedCart} onOpenChange={() => setSelectedCart(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Detalhes do Carrinho</DialogTitle>
            <DialogDescription>
              {selectedCart?.customer_name || 'Cliente Anonimo'} - {selectedCart?.hours_abandoned}h abandonado
            </DialogDescription>
          </DialogHeader>
          {selectedCart && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-zinc-500">Email</p>
                  <p className="font-medium">{selectedCart.customer_email || '-'}</p>
                </div>
                <div>
                  <p className="text-zinc-500">Telefone</p>
                  <p className="font-medium">{selectedCart.customer_phone || '-'}</p>
                </div>
              </div>
              
              <div>
                <p className="text-sm text-zinc-500 mb-2">Itens no Carrinho</p>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {selectedCart.items?.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-2 bg-zinc-50 rounded">
                      {item.image_url && (
                        <img src={item.image_url} alt={item.perfume_name} className="w-12 h-12 object-cover" />
                      )}
                      <div className="flex-1">
                        <p className="font-medium text-sm">{item.perfume_name}</p>
                        <p className="text-xs text-zinc-500">{item.brand}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm">x{item.quantity}</p>
                        <p className="font-medium">{formatCurrency(item.price)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="flex justify-between items-center pt-4 border-t">
                <span className="text-lg font-medium">Total:</span>
                <span className="text-xl font-bold text-emerald-600">{formatCurrency(selectedCart.total)}</span>
              </div>
              
              {!selectedCart.already_notified && (selectedCart.customer_email || selectedCart.customer_phone) && (
                <Button 
                  className="w-full rounded-none bg-[#d4af37] text-zinc-900 hover:bg-[#c4a030]"
                  onClick={() => {
                    sendSingleNotification(selectedCart.cart_id);
                    setSelectedCart(null);
                  }}
                >
                  <Send className="w-4 h-4 mr-2" />
                  Enviar Notificacao de Recuperacao
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AbandonedCartsPage;
