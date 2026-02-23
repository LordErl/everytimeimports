import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { perfumeApi, checkoutApi, couponApi } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { 
  ShoppingBag, 
  CreditCard, 
  QrCode, 
  FileText, 
  ChevronLeft, 
  Loader2,
  CheckCircle,
  Tag,
  Star,
  Gift
} from 'lucide-react';

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { cart, user, settings, setCartOpen } = useApp();
  const [perfumeDetails, setPerfumeDetails] = useState({});
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: Review, 2: Shipping, 3: Payment
  const [orderResult, setOrderResult] = useState(null);
  
  // Form state
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: '',
    cpf: '',
    // Shipping
    zipCode: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: '',
    // Payment
    paymentMethod: 'pix',
    paymentGateway: 'mercadopago',
    // Coupon
    couponCode: '',
    couponDiscount: 0,
    couponId: null,
    // Loyalty
    useLoyaltyDiscount: true,
    usePoints: 0
  });
  
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');
  const [couponApplied, setCouponApplied] = useState(null);
  const [addressLoading, setAddressLoading] = useState(false);

  // Fetch perfume details
  useEffect(() => {
    const fetchDetails = async () => {
      if (!cart?.items?.length) return;
      const details = {};
      for (const item of cart.items) {
        if (!perfumeDetails[item.perfume_id]) {
          try {
            const res = await perfumeApi.getById(item.perfume_id);
            details[item.perfume_id] = res.data;
          } catch (error) {
            console.error('Error fetching perfume:', error);
          }
        }
      }
      setPerfumeDetails(prev => ({ ...prev, ...details }));
    };
    fetchDetails();
  }, [cart?.items]);

  // Pre-fill user data
  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        name: user.name || prev.name,
        email: user.email || prev.email,
        phone: user.phone || prev.phone
      }));
    }
  }, [user]);

  // Calculate totals
  const totals = useMemo(() => {
    const subtotal = cart?.total || 0;
    let loyaltyDiscount = 0;
    let pointsDiscount = 0;
    
    // Loyalty discount based on user level
    if (user && formData.useLoyaltyDiscount) {
      const levelDiscounts = { bronze: 0, silver: 0.05, gold: 0.10, platinum: 0.15 };
      const discount = levelDiscounts[user.loyalty_level] || 0;
      loyaltyDiscount = subtotal * discount;
    }
    
    // Points discount
    if (user && formData.usePoints > 0) {
      const pointValue = settings?.points_value || 0.01;
      pointsDiscount = Math.min(formData.usePoints * pointValue, subtotal - loyaltyDiscount);
    }
    
    const couponDiscount = couponApplied?.discount_amount || 0;
    const total = Math.max(0, subtotal - loyaltyDiscount - pointsDiscount - couponDiscount);
    
    return { subtotal, loyaltyDiscount, pointsDiscount, couponDiscount, total };
  }, [cart?.total, user, formData.useLoyaltyDiscount, formData.usePoints, couponApplied, settings]);

  // Validate coupon
  const validateCoupon = async () => {
    if (!formData.couponCode.trim()) return;
    setCouponLoading(true);
    setCouponError('');
    
    try {
      const res = await couponApi.validate({
        code: formData.couponCode.toUpperCase(),
        cart_total: cart?.total || 0,
        perfume_ids: cart?.items?.map(i => i.perfume_id) || []
      });
      
      if (res.data.valid) {
        setCouponApplied(res.data);
        setCouponError('');
      } else {
        setCouponError(res.data.message || 'Cupom inválido');
        setCouponApplied(null);
      }
    } catch (error) {
      setCouponError(error.response?.data?.detail || 'Cupom não encontrado');
      setCouponApplied(null);
    } finally {
      setCouponLoading(false);
    }
  };

  // Fetch address from CEP
  const fetchAddress = async (cep) => {
    const cleanCep = cep.replace(/\D/g, '');
    if (cleanCep.length !== 8) return;
    
    setAddressLoading(true);
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
      const data = await response.json();
      
      if (!data.erro) {
        setFormData(prev => ({
          ...prev,
          street: data.logradouro || '',
          neighborhood: data.bairro || '',
          city: data.localidade || '',
          state: data.uf || ''
        }));
      }
    } catch (error) {
      console.error('CEP lookup error:', error);
    } finally {
      setAddressLoading(false);
    }
  };

  // Handle form change
  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    if (field === 'zipCode' && value.replace(/\D/g, '').length === 8) {
      fetchAddress(value);
    }
  };

  // Submit order
  const handleSubmit = async () => {
    setLoading(true);
    try {
      const checkoutData = {
        cart_id: cart.id,
        payment_method: formData.paymentMethod,
        payment_gateway: formData.paymentGateway,
        payer_name: formData.name,
        payer_email: formData.email,
        payer_document: formData.cpf.replace(/\D/g, ''),
        shipping_address: {
          name: formData.name,
          phone: formData.phone,
          email: formData.email,
          zip_code: formData.zipCode,
          street: formData.street,
          number: formData.number,
          complement: formData.complement,
          neighborhood: formData.neighborhood,
          city: formData.city,
          state: formData.state
        },
        use_loyalty_discount: formData.useLoyaltyDiscount,
        use_points: formData.usePoints,
        coupon_id: couponApplied?.coupon_id
      };
      
      const res = await checkoutApi.createOrder(checkoutData, user?.id);
      setOrderResult(res.data);
      setStep(4); // Success step
    } catch (error) {
      alert(error.response?.data?.detail || 'Erro ao processar pedido');
    } finally {
      setLoading(false);
    }
  };

  // If cart is empty
  if (!cart?.items?.length && !orderResult) {
    return (
      <div className="min-h-screen bg-zinc-50 py-12">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <ShoppingBag className="w-16 h-16 text-zinc-300 mx-auto mb-4" />
          <h1 className="font-serif text-2xl mb-4">Seu carrinho está vazio</h1>
          <Button asChild className="rounded-none">
            <Link to="/catalogo">Explorar Catálogo</Link>
          </Button>
        </div>
      </div>
    );
  }

  // Success step
  if (step === 4 && orderResult) {
    return (
      <div className="min-h-screen bg-zinc-50 py-12">
        <div className="max-w-2xl mx-auto px-4">
          <Card className="rounded-none">
            <CardContent className="pt-8 text-center">
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h1 className="font-serif text-2xl mb-2">Pedido Realizado!</h1>
              <p className="text-zinc-500 mb-6">
                Pedido #{orderResult.order_id?.slice(0, 8)}
              </p>
              
              {/* PIX Payment */}
              {formData.paymentMethod === 'pix' && orderResult.payment_data?.qr_code_base64 && (
                <div className="mb-6">
                  <p className="text-sm text-zinc-600 mb-4">
                    Escaneie o QR Code abaixo para pagar via PIX:
                  </p>
                  <img 
                    src={`data:image/png;base64,${orderResult.payment_data.qr_code_base64}`}
                    alt="QR Code PIX"
                    className="w-48 h-48 mx-auto border p-2"
                  />
                  {orderResult.payment_data?.qr_code && (
                    <div className="mt-4">
                      <p className="text-xs text-zinc-500 mb-2">Ou copie o código:</p>
                      <Input 
                        value={orderResult.payment_data.qr_code}
                        readOnly
                        className="text-xs rounded-none"
                        onClick={(e) => {
                          e.target.select();
                          navigator.clipboard.writeText(orderResult.payment_data.qr_code);
                        }}
                      />
                    </div>
                  )}
                </div>
              )}
              
              {/* Boleto Payment */}
              {formData.paymentMethod === 'boleto' && (
                <div className="mb-6">
                  {orderResult.payment_data?.external_resource_url && (
                    <Button asChild className="rounded-none mb-4">
                      <a href={orderResult.payment_data.external_resource_url} target="_blank" rel="noopener noreferrer">
                        <FileText className="w-4 h-4 mr-2" />
                        Visualizar Boleto
                      </a>
                    </Button>
                  )}
                  {orderResult.payment_data?.barcode && (
                    <div className="mt-4">
                      <p className="text-xs text-zinc-500 mb-2">Código de barras:</p>
                      <Input 
                        value={orderResult.payment_data.barcode}
                        readOnly
                        className="text-xs rounded-none font-mono"
                        onClick={(e) => {
                          e.target.select();
                          navigator.clipboard.writeText(orderResult.payment_data.barcode);
                        }}
                      />
                    </div>
                  )}
                </div>
              )}
              
              {/* Credit Card - Redirect */}
              {formData.paymentMethod === 'credit_card' && orderResult.payment_data?.init_point && (
                <div className="mb-6">
                  <p className="text-sm text-zinc-600 mb-4">
                    Você será redirecionado para o Mercado Pago para finalizar o pagamento.
                  </p>
                  <Button asChild className="rounded-none">
                    <a href={orderResult.payment_data.init_point} target="_blank" rel="noopener noreferrer">
                      <CreditCard className="w-4 h-4 mr-2" />
                      Pagar com Cartão
                    </a>
                  </Button>
                </div>
              )}
              
              {orderResult.points_earned > 0 && (
                <div className="bg-[#d4af37]/10 p-4 rounded-none mb-6">
                  <Gift className="w-6 h-6 text-[#d4af37] mx-auto mb-2" />
                  <p className="text-sm">
                    Você ganhou <strong>{orderResult.points_earned} pontos</strong> com esta compra!
                  </p>
                </div>
              )}
              
              <div className="flex gap-4 justify-center">
                <Button asChild variant="outline" className="rounded-none">
                  <Link to={`/pedido/${orderResult.order_id}`}>
                    Acompanhar Pedido
                  </Link>
                </Button>
                <Button asChild className="rounded-none">
                  <Link to="/">Voltar à Loja</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 py-8" data-testid="checkout-page">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" onClick={() => navigate(-1)} className="rounded-none">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Voltar
          </Button>
          <h1 className="font-serif text-2xl">Checkout</h1>
        </div>
        
        {/* Progress Steps */}
        <div className="flex justify-center mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                step >= s ? 'bg-[#d4af37] text-white' : 'bg-zinc-200 text-zinc-500'
              }`}>
                {s}
              </div>
              {s < 3 && <div className={`w-16 h-0.5 ${step > s ? 'bg-[#d4af37]' : 'bg-zinc-200'}`} />}
            </div>
          ))}
        </div>
        
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Step 1: Review Cart */}
            {step === 1 && (
              <Card className="rounded-none">
                <CardHeader>
                  <CardTitle>Revise seu Pedido</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {cart?.items?.map(item => {
                      const perfume = perfumeDetails[item.perfume_id];
                      return (
                        <div key={item.perfume_id} className="flex gap-4 py-3 border-b">
                          <img
                            src={perfume?.images?.[0] || 'https://images.pexels.com/photos/755992/pexels-photo-755992.jpeg'}
                            alt={perfume?.name}
                            className="w-16 h-20 object-cover bg-zinc-100"
                          />
                          <div className="flex-1">
                            <p className="text-xs text-zinc-400 uppercase">{perfume?.brand}</p>
                            <p className="font-medium">{perfume?.name}</p>
                            <p className="text-sm text-zinc-500">Qtd: {item.quantity}</p>
                          </div>
                          <p className="font-medium">
                            R$ {(item.price * item.quantity).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                  
                  {/* Coupon Field */}
                  <div className="mt-6 pt-6 border-t">
                    <Label className="text-xs uppercase tracking-wider">Cupom de Desconto</Label>
                    <div className="flex gap-2 mt-2">
                      <Input
                        value={formData.couponCode}
                        onChange={(e) => handleChange('couponCode', e.target.value.toUpperCase())}
                        placeholder="Digite o código"
                        className="rounded-none"
                        data-testid="coupon-input"
                      />
                      <Button 
                        type="button"
                        variant="outline"
                        className="rounded-none"
                        onClick={validateCoupon}
                        disabled={couponLoading}
                        data-testid="apply-coupon-btn"
                      >
                        {couponLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Tag className="w-4 h-4" />}
                      </Button>
                    </div>
                    {couponError && <p className="text-red-500 text-xs mt-1">{couponError}</p>}
                    {couponApplied && (
                      <p className="text-green-600 text-xs mt-1">
                        ✓ Cupom aplicado: {couponApplied.discount_type === 'percentage' 
                          ? `${couponApplied.discount_value}% de desconto`
                          : `R$ ${couponApplied.discount_amount?.toFixed(2)} de desconto`}
                      </p>
                    )}
                  </div>
                  
                  {/* Loyalty Options (if user is logged in) */}
                  {user && (
                    <div className="mt-6 pt-6 border-t">
                      <div className="flex items-center gap-2 mb-4">
                        <Star className="w-5 h-5 text-[#d4af37]" />
                        <span className="font-medium">Clube de Fidelidade</span>
                        <span className="text-xs bg-[#d4af37]/10 text-[#d4af37] px-2 py-0.5 uppercase">
                          {user.loyalty_level}
                        </span>
                      </div>
                      
                      {totals.loyaltyDiscount > 0 && (
                        <label className="flex items-center gap-2 mb-3">
                          <input
                            type="checkbox"
                            checked={formData.useLoyaltyDiscount}
                            onChange={(e) => handleChange('useLoyaltyDiscount', e.target.checked)}
                          />
                          <span className="text-sm">
                            Usar desconto de nível ({((user.loyalty_level === 'gold' ? 10 : user.loyalty_level === 'platinum' ? 15 : user.loyalty_level === 'silver' ? 5 : 0)}% = R$ {totals.loyaltyDiscount.toFixed(2)})
                          </span>
                        </label>
                      )}
                      
                      {user.loyalty_points > 0 && (
                        <div>
                          <Label className="text-xs">Usar pontos (saldo: {user.loyalty_points})</Label>
                          <Input
                            type="number"
                            min={0}
                            max={user.loyalty_points}
                            value={formData.usePoints}
                            onChange={(e) => handleChange('usePoints', Math.min(parseInt(e.target.value) || 0, user.loyalty_points))}
                            className="rounded-none mt-1 w-32"
                          />
                          {formData.usePoints > 0 && (
                            <p className="text-xs text-zinc-500 mt-1">
                              = R$ {(formData.usePoints * (settings?.points_value || 0.01)).toFixed(2)} de desconto
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                  
                  <div className="mt-6">
                    <Button 
                      className="w-full rounded-none h-12 bg-zinc-900"
                      onClick={() => setStep(2)}
                      data-testid="continue-to-shipping"
                    >
                      Continuar para Entrega
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
            
            {/* Step 2: Shipping */}
            {step === 2 && (
              <Card className="rounded-none">
                <CardHeader>
                  <CardTitle>Dados de Entrega</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs uppercase tracking-wider">Nome Completo</Label>
                      <Input
                        value={formData.name}
                        onChange={(e) => handleChange('name', e.target.value)}
                        className="rounded-none mt-1"
                        data-testid="shipping-name"
                      />
                    </div>
                    <div>
                      <Label className="text-xs uppercase tracking-wider">E-mail</Label>
                      <Input
                        type="email"
                        value={formData.email}
                        onChange={(e) => handleChange('email', e.target.value)}
                        className="rounded-none mt-1"
                        data-testid="shipping-email"
                      />
                    </div>
                    <div>
                      <Label className="text-xs uppercase tracking-wider">Telefone</Label>
                      <Input
                        value={formData.phone}
                        onChange={(e) => handleChange('phone', e.target.value)}
                        placeholder="(00) 00000-0000"
                        className="rounded-none mt-1"
                        data-testid="shipping-phone"
                      />
                    </div>
                    <div>
                      <Label className="text-xs uppercase tracking-wider">CPF</Label>
                      <Input
                        value={formData.cpf}
                        onChange={(e) => handleChange('cpf', e.target.value)}
                        placeholder="000.000.000-00"
                        className="rounded-none mt-1"
                        data-testid="shipping-cpf"
                      />
                    </div>
                  </div>
                  
                  <div className="border-t pt-4 mt-4">
                    <h4 className="font-medium mb-4">Endereço</h4>
                    <div className="grid md:grid-cols-3 gap-4">
                      <div>
                        <Label className="text-xs uppercase tracking-wider">CEP</Label>
                        <div className="flex gap-2 mt-1">
                          <Input
                            value={formData.zipCode}
                            onChange={(e) => handleChange('zipCode', e.target.value)}
                            placeholder="00000-000"
                            className="rounded-none"
                            data-testid="shipping-cep"
                          />
                          {addressLoading && <Loader2 className="w-5 h-5 animate-spin" />}
                        </div>
                      </div>
                    </div>
                    <div className="grid md:grid-cols-4 gap-4 mt-4">
                      <div className="md:col-span-3">
                        <Label className="text-xs uppercase tracking-wider">Rua</Label>
                        <Input
                          value={formData.street}
                          onChange={(e) => handleChange('street', e.target.value)}
                          className="rounded-none mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs uppercase tracking-wider">Número</Label>
                        <Input
                          value={formData.number}
                          onChange={(e) => handleChange('number', e.target.value)}
                          className="rounded-none mt-1"
                          data-testid="shipping-number"
                        />
                      </div>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4 mt-4">
                      <div>
                        <Label className="text-xs uppercase tracking-wider">Complemento</Label>
                        <Input
                          value={formData.complement}
                          onChange={(e) => handleChange('complement', e.target.value)}
                          placeholder="Apto, Bloco, etc."
                          className="rounded-none mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs uppercase tracking-wider">Bairro</Label>
                        <Input
                          value={formData.neighborhood}
                          onChange={(e) => handleChange('neighborhood', e.target.value)}
                          className="rounded-none mt-1"
                        />
                      </div>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4 mt-4">
                      <div>
                        <Label className="text-xs uppercase tracking-wider">Cidade</Label>
                        <Input
                          value={formData.city}
                          onChange={(e) => handleChange('city', e.target.value)}
                          className="rounded-none mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs uppercase tracking-wider">Estado</Label>
                        <Select value={formData.state} onValueChange={(v) => handleChange('state', v)}>
                          <SelectTrigger className="rounded-none mt-1">
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                          <SelectContent>
                            {['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'].map(uf => (
                              <SelectItem key={uf} value={uf}>{uf}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-4 mt-6">
                    <Button variant="outline" className="rounded-none" onClick={() => setStep(1)}>
                      Voltar
                    </Button>
                    <Button 
                      className="flex-1 rounded-none h-12 bg-zinc-900"
                      onClick={() => setStep(3)}
                      disabled={!formData.name || !formData.email || !formData.cpf || !formData.zipCode || !formData.street || !formData.number || !formData.city || !formData.state}
                      data-testid="continue-to-payment"
                    >
                      Continuar para Pagamento
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
            
            {/* Step 3: Payment */}
            {step === 3 && (
              <Card className="rounded-none">
                <CardHeader>
                  <CardTitle>Forma de Pagamento</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Payment Gateway */}
                  <div>
                    <Label className="text-xs uppercase tracking-wider mb-3 block">Gateway de Pagamento</Label>
                    <RadioGroup 
                      value={formData.paymentGateway}
                      onValueChange={(v) => handleChange('paymentGateway', v)}
                      className="space-y-2"
                    >
                      <label className="flex items-center gap-3 p-3 border cursor-pointer hover:bg-zinc-50">
                        <RadioGroupItem value="mercadopago" id="gw-mp" />
                        <span>Mercado Pago</span>
                      </label>
                      {settings?.cora_enabled && (
                        <label className="flex items-center gap-3 p-3 border cursor-pointer hover:bg-zinc-50">
                          <RadioGroupItem value="cora" id="gw-cora" />
                          <span>Banco Cora (Boleto)</span>
                        </label>
                      )}
                    </RadioGroup>
                  </div>
                  
                  {/* Payment Method */}
                  <div>
                    <Label className="text-xs uppercase tracking-wider mb-3 block">Método de Pagamento</Label>
                    <RadioGroup 
                      value={formData.paymentMethod}
                      onValueChange={(v) => handleChange('paymentMethod', v)}
                      className="grid md:grid-cols-3 gap-4"
                    >
                      {formData.paymentGateway === 'mercadopago' && (
                        <>
                          <label className={`flex flex-col items-center gap-2 p-4 border cursor-pointer hover:bg-zinc-50 ${formData.paymentMethod === 'pix' ? 'border-[#d4af37] bg-[#d4af37]/5' : ''}`}>
                            <RadioGroupItem value="pix" id="pm-pix" className="sr-only" />
                            <QrCode className="w-8 h-8 text-[#d4af37]" />
                            <span className="font-medium">PIX</span>
                            <span className="text-xs text-zinc-500">Aprovação imediata</span>
                          </label>
                          <label className={`flex flex-col items-center gap-2 p-4 border cursor-pointer hover:bg-zinc-50 ${formData.paymentMethod === 'credit_card' ? 'border-[#d4af37] bg-[#d4af37]/5' : ''}`}>
                            <RadioGroupItem value="credit_card" id="pm-cc" className="sr-only" />
                            <CreditCard className="w-8 h-8 text-[#d4af37]" />
                            <span className="font-medium">Cartão</span>
                            <span className="text-xs text-zinc-500">Até 12x</span>
                          </label>
                          <label className={`flex flex-col items-center gap-2 p-4 border cursor-pointer hover:bg-zinc-50 ${formData.paymentMethod === 'boleto' ? 'border-[#d4af37] bg-[#d4af37]/5' : ''}`}>
                            <RadioGroupItem value="boleto" id="pm-boleto" className="sr-only" />
                            <FileText className="w-8 h-8 text-[#d4af37]" />
                            <span className="font-medium">Boleto</span>
                            <span className="text-xs text-zinc-500">Até 3 dias úteis</span>
                          </label>
                        </>
                      )}
                      {formData.paymentGateway === 'cora' && (
                        <label className={`flex flex-col items-center gap-2 p-4 border cursor-pointer hover:bg-zinc-50 ${formData.paymentMethod === 'boleto' ? 'border-[#d4af37] bg-[#d4af37]/5' : ''}`}>
                          <RadioGroupItem value="boleto" id="pm-boleto-cora" className="sr-only" />
                          <FileText className="w-8 h-8 text-[#d4af37]" />
                          <span className="font-medium">Boleto Bancário</span>
                          <span className="text-xs text-zinc-500">Via Banco Cora</span>
                        </label>
                      )}
                    </RadioGroup>
                  </div>
                  
                  <div className="flex gap-4 mt-6">
                    <Button variant="outline" className="rounded-none" onClick={() => setStep(2)}>
                      Voltar
                    </Button>
                    <Button 
                      className="flex-1 rounded-none h-12 bg-[#d4af37] hover:bg-[#c9a42f] text-zinc-900"
                      onClick={handleSubmit}
                      disabled={loading}
                      data-testid="place-order-btn"
                    >
                      {loading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        `Finalizar Pedido - R$ ${totals.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
          
          {/* Order Summary Sidebar */}
          <div>
            <Card className="rounded-none sticky top-4">
              <CardHeader>
                <CardTitle className="text-lg">Resumo do Pedido</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span>Subtotal</span>
                  <span>R$ {totals.subtotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                </div>
                
                {totals.loyaltyDiscount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Desconto Fidelidade</span>
                    <span>- R$ {totals.loyaltyDiscount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                
                {totals.pointsDiscount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Desconto Pontos</span>
                    <span>- R$ {totals.pointsDiscount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                
                {totals.couponDiscount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Cupom</span>
                    <span>- R$ {totals.couponDiscount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                
                <div className="flex justify-between text-sm">
                  <span>Frete</span>
                  <span className="text-green-600">Grátis</span>
                </div>
                
                <div className="border-t pt-3 flex justify-between font-medium">
                  <span>Total</span>
                  <span className="font-serif text-lg">
                    R$ {totals.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                
                {user && (
                  <div className="bg-[#d4af37]/10 p-3 mt-4 text-sm">
                    <div className="flex items-center gap-2 mb-1">
                      <Star className="w-4 h-4 text-[#d4af37]" />
                      <span className="font-medium">Nível {user.loyalty_level}</span>
                    </div>
                    <p className="text-xs text-zinc-600">
                      +{Math.floor(totals.total * (settings?.points_per_real || 1))} pontos nesta compra
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
