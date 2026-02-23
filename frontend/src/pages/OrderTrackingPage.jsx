import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { orderTrackingApi } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Package, Check, Truck, MapPin, Clock, AlertCircle, Home } from 'lucide-react';

const OrderTrackingPage = () => {
  const { orderId: paramOrderId } = useParams();
  const [searchParams] = useSearchParams();
  const [orderId, setOrderId] = useState(paramOrderId || searchParams.get('id') || '');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchOrder = async (id) => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await orderTrackingApi.track(id);
      setOrder(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Pedido não encontrado');
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramOrderId) {
      fetchOrder(paramOrderId);
    }
  }, [paramOrderId]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (orderId.trim()) {
      fetchOrder(orderId.trim());
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
      case 'awaiting_payment':
        return <Clock className="w-5 h-5" />;
      case 'paid':
        return <Check className="w-5 h-5" />;
      case 'shipped':
        return <Truck className="w-5 h-5" />;
      case 'delivered':
        return <Package className="w-5 h-5" />;
      case 'cancelled':
        return <AlertCircle className="w-5 h-5" />;
      default:
        return <Package className="w-5 h-5" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
      case 'awaiting_payment':
        return 'bg-yellow-100 text-yellow-800 border-yellow-500';
      case 'paid':
        return 'bg-green-100 text-green-800 border-green-500';
      case 'shipped':
        return 'bg-blue-100 text-blue-800 border-blue-500';
      case 'delivered':
        return 'bg-emerald-100 text-emerald-800 border-emerald-500';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-500';
      default:
        return 'bg-zinc-100 text-zinc-800 border-zinc-500';
    }
  };

  const statusSteps = ['pending', 'paid', 'shipped', 'delivered'];
  const currentStepIndex = order ? statusSteps.indexOf(order.status) : -1;

  return (
    <div className="min-h-screen bg-zinc-50 py-12" data-testid="order-tracking-page">
      <div className="max-w-3xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="font-serif text-3xl mb-2">Acompanhe seu Pedido</h1>
          <p className="text-zinc-500">Digite o número do seu pedido para ver o status atual</p>
        </div>

        {/* Search Form */}
        <Card className="rounded-none mb-8">
          <CardContent className="pt-6">
            <form onSubmit={handleSearch} className="flex gap-3">
              <Input
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="Digite o código do pedido"
                className="rounded-none flex-1"
                data-testid="order-id-input"
              />
              <Button type="submit" className="rounded-none" disabled={loading} data-testid="search-order-btn">
                {loading ? 'Buscando...' : 'Buscar'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Error State */}
        {error && (
          <Card className="rounded-none mb-8 border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 text-red-600">
                <AlertCircle className="w-5 h-5" />
                <p>{error}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Order Details */}
        {order && (
          <>
            {/* Status Card */}
            <Card className="rounded-none mb-6">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Pedido #{order.order_id.slice(0, 8)}</span>
                  <span className={`px-3 py-1 text-sm rounded-none border-l-4 ${getStatusColor(order.status)}`}>
                    {order.status_display?.label || order.status}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* Progress Bar */}
                {order.status !== 'cancelled' && (
                  <div className="mb-8">
                    <div className="flex justify-between relative">
                      {statusSteps.map((step, index) => {
                        const isActive = index <= currentStepIndex;
                        const isCurrent = index === currentStepIndex;
                        return (
                          <div key={step} className="flex flex-col items-center z-10">
                            <div
                              className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                isActive
                                  ? 'bg-[#d4af37] text-white'
                                  : 'bg-zinc-200 text-zinc-400'
                              } ${isCurrent ? 'ring-4 ring-[#d4af37]/30' : ''}`}
                            >
                              {getStatusIcon(step)}
                            </div>
                            <p className={`text-xs mt-2 ${isActive ? 'text-zinc-900' : 'text-zinc-400'}`}>
                              {step === 'pending' && 'Aguardando'}
                              {step === 'paid' && 'Pago'}
                              {step === 'shipped' && 'Enviado'}
                              {step === 'delivered' && 'Entregue'}
                            </p>
                          </div>
                        );
                      })}
                      {/* Progress Line */}
                      <div className="absolute top-5 left-0 right-0 h-0.5 bg-zinc-200 -z-0">
                        <div
                          className="h-full bg-[#d4af37] transition-all"
                          style={{ width: `${(currentStepIndex / (statusSteps.length - 1)) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Order Info */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-medium mb-3">Detalhes do Pedido</h4>
                    <div className="space-y-2 text-sm">
                      <p className="flex justify-between">
                        <span className="text-zinc-500">Data:</span>
                        <span>{new Date(order.created_at).toLocaleDateString('pt-BR')}</span>
                      </p>
                      <p className="flex justify-between">
                        <span className="text-zinc-500">Pagamento:</span>
                        <span className="capitalize">{order.payment_method}</span>
                      </p>
                      <p className="flex justify-between font-medium">
                        <span className="text-zinc-500">Total:</span>
                        <span>R$ {order.total.toFixed(2)}</span>
                      </p>
                    </div>
                  </div>

                  {order.shipping_address && (
                    <div>
                      <h4 className="font-medium mb-3">Endereço de Entrega</h4>
                      <div className="text-sm text-zinc-600">
                        <p>{order.shipping_address.street}, {order.shipping_address.number}</p>
                        {order.shipping_address.complement && <p>{order.shipping_address.complement}</p>}
                        <p>{order.shipping_address.neighborhood}</p>
                        <p>{order.shipping_address.city} - {order.shipping_address.state}</p>
                        <p>CEP: {order.shipping_address.zip_code}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Tracking Code */}
                {order.current_tracking?.code && (
                  <div className="mt-6 p-4 bg-zinc-100 border-l-4 border-[#d4af37]">
                    <h4 className="font-medium mb-1">Código de Rastreio</h4>
                    <p className="font-mono text-lg">{order.current_tracking.code}</p>
                    {order.current_tracking.carrier && (
                      <p className="text-sm text-zinc-500">Transportadora: {order.current_tracking.carrier}</p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Items */}
            <Card className="rounded-none mb-6">
              <CardHeader>
                <CardTitle>Itens do Pedido</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {order.items.map((item, index) => (
                    <div key={index} className="flex gap-4 p-3 bg-zinc-50">
                      {item.image_url && (
                        <img
                          src={item.image_url}
                          alt={item.perfume_name}
                          className="w-16 h-16 object-cover"
                        />
                      )}
                      <div className="flex-1">
                        <p className="font-medium">{item.perfume_name}</p>
                        <p className="text-sm text-zinc-500">Qtd: {item.quantity}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">R$ {item.total_price?.toFixed(2)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Tracking History */}
            {order.tracking_history && order.tracking_history.length > 0 && (
              <Card className="rounded-none">
                <CardHeader>
                  <CardTitle>Histórico de Rastreamento</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {order.tracking_history.map((tracking, index) => (
                      <div key={tracking.id || index} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className={`w-3 h-3 rounded-full ${index === 0 ? 'bg-[#d4af37]' : 'bg-zinc-300'}`} />
                          {index < order.tracking_history.length - 1 && (
                            <div className="w-0.5 h-full bg-zinc-200 my-1" />
                          )}
                        </div>
                        <div className="flex-1 pb-4">
                          <p className="font-medium">{tracking.status}</p>
                          {tracking.description && (
                            <p className="text-sm text-zinc-600">{tracking.description}</p>
                          )}
                          {tracking.location && (
                            <p className="text-sm text-zinc-500 flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {tracking.location}
                            </p>
                          )}
                          <p className="text-xs text-zinc-400 mt-1">
                            {new Date(tracking.created_at).toLocaleString('pt-BR')}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}

        {/* Back to Home */}
        <div className="text-center mt-8">
          <Link to="/">
            <Button variant="outline" className="rounded-none">
              <Home className="w-4 h-4 mr-2" />
              Voltar para a Loja
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default OrderTrackingPage;
