import React, { useState, useEffect } from 'react';
import { adminApi } from '../../../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { 
  TrendingUp, 
  TrendingDown, 
  Users, 
  ShoppingCart, 
  DollarSign,
  BarChart3,
  PieChart,
  Target,
  Award
} from 'lucide-react';

const AnalyticsDashboard = () => {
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

  const formatCurrency = (value) => {
    return `R$ ${(value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
  };

  const GrowthIndicator = ({ value }) => {
    const isPositive = value >= 0;
    return (
      <span className={`flex items-center text-xs ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
        {isPositive ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
        {isPositive ? '+' : ''}{value}%
      </span>
    );
  };

  return (
    <div className="p-6" data-testid="admin-analytics">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-2xl">Analytics Avancado</h1>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-40 rounded-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="today">Hoje</SelectItem>
            <SelectItem value="yesterday">Ontem</SelectItem>
            <SelectItem value="week">Ultima Semana</SelectItem>
            <SelectItem value="month">Este Mes</SelectItem>
            <SelectItem value="quarter">Trimestre</SelectItem>
            <SelectItem value="year">Este Ano</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {data && (
        <>
          {/* Sales Overview - Main KPIs */}
          <div className="grid md:grid-cols-4 gap-4 mb-6">
            <Card className="rounded-none border-l-4 border-l-emerald-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-zinc-500 flex items-center gap-2">
                  <DollarSign className="w-4 h-4" />
                  Receita Total
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-emerald-600">
                  {formatCurrency(data.sales?.total_revenue)}
                </p>
                <GrowthIndicator value={data.sales?.revenue_growth || 0} />
              </CardContent>
            </Card>
            
            <Card className="rounded-none border-l-4 border-l-blue-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-zinc-500 flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4" />
                  Total de Pedidos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-blue-600">{data.sales?.total_orders || 0}</p>
                <GrowthIndicator value={data.sales?.orders_growth || 0} />
              </CardContent>
            </Card>
            
            <Card className="rounded-none border-l-4 border-l-purple-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-zinc-500 flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Ticket Medio
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-purple-600">
                  {formatCurrency(data.sales?.avg_order_value)}
                </p>
              </CardContent>
            </Card>
            
            <Card className="rounded-none border-l-4 border-l-orange-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-zinc-500 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  Taxa de Abandono
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-orange-600">{data.marketing?.abandonment_rate || 0}%</p>
                <p className="text-xs text-zinc-500">
                  {data.marketing?.recovery_rate || 0}% taxa de recuperacao
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Customer & Marketing Metrics */}
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <Card className="rounded-none">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Clientes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center p-3 bg-zinc-50 rounded">
                    <p className="text-xs text-zinc-500">Novos Clientes</p>
                    <p className="text-xl font-bold text-blue-600">{data.customers?.new_customers || 0}</p>
                  </div>
                  <div className="text-center p-3 bg-zinc-50 rounded">
                    <p className="text-xs text-zinc-500">Novos Leads</p>
                    <p className="text-xl font-bold text-green-600">{data.customers?.new_leads || 0}</p>
                  </div>
                  <div className="text-center p-3 bg-zinc-50 rounded">
                    <p className="text-xs text-zinc-500">Taxa de Conversao</p>
                    <p className="text-xl font-bold text-purple-600">{data.customers?.conversion_rate || 0}%</p>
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
                <CardTitle className="flex items-center gap-2">
                  <Award className="w-5 h-5" />
                  Programa de Fidelidade
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="text-center p-3 bg-green-50 rounded">
                    <p className="text-xs text-zinc-500">Pontos Emitidos</p>
                    <p className="text-xl font-bold text-green-600">+{data.loyalty?.points_earned || 0}</p>
                  </div>
                  <div className="text-center p-3 bg-red-50 rounded">
                    <p className="text-xs text-zinc-500">Pontos Resgatados</p>
                    <p className="text-xl font-bold text-red-600">-{data.loyalty?.points_redeemed || 0}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center p-2 bg-zinc-800 text-white rounded">
                    <span className="text-sm">Platina</span>
                    <span className="font-medium">{data.loyalty?.users_by_level?.platinum || 0} usuarios</span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-yellow-100 rounded">
                    <span className="text-sm">Ouro</span>
                    <span className="font-medium">{data.loyalty?.users_by_level?.gold || 0} usuarios</span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-zinc-200 rounded">
                    <span className="text-sm">Prata</span>
                    <span className="font-medium">{data.loyalty?.users_by_level?.silver || 0} usuarios</span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-amber-100 rounded">
                    <span className="text-sm">Bronze</span>
                    <span className="font-medium">{data.loyalty?.users_by_level?.bronze || 0} usuarios</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Marketing Funnel */}
          <Card className="rounded-none mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PieChart className="w-5 h-5" />
                Funil de Marketing
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-5 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded">
                  <p className="text-xs text-zinc-500 mb-1">Carrinhos Criados</p>
                  <p className="text-2xl font-bold text-blue-600">{data.marketing?.total_carts || 0}</p>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded">
                  <p className="text-xs text-zinc-500 mb-1">Com Itens</p>
                  <p className="text-2xl font-bold text-purple-600">{data.marketing?.carts_with_items || 0}</p>
                </div>
                <div className="text-center p-4 bg-green-50 rounded">
                  <p className="text-xs text-zinc-500 mb-1">Pedidos Concluidos</p>
                  <p className="text-2xl font-bold text-green-600">{data.marketing?.completed_orders || 0}</p>
                </div>
                <div className="text-center p-4 bg-orange-50 rounded">
                  <p className="text-xs text-zinc-500 mb-1">Cupons Usados</p>
                  <p className="text-2xl font-bold text-orange-600">{data.marketing?.coupons_used || 0}</p>
                </div>
                <div className="text-center p-4 bg-emerald-50 rounded">
                  <p className="text-xs text-zinc-500 mb-1">Recuperados</p>
                  <p className="text-2xl font-bold text-emerald-600">{data.marketing?.recovery_converted || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>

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
                          {formatCurrency(product.revenue)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-center text-zinc-500 py-8">Nenhuma venda no periodo</p>
              )}
            </CardContent>
          </Card>

          {/* Daily Sales Chart */}
          {data.sales_by_day?.length > 0 && (
            <Card className="rounded-none">
              <CardHeader>
                <CardTitle>Vendas por Dia</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-end gap-1 border-b border-l border-zinc-200 p-4">
                  {data.sales_by_day.map((day, index) => {
                    const maxRevenue = Math.max(...data.sales_by_day.map(d => d.revenue || 0));
                    const height = maxRevenue > 0 ? ((day.revenue || 0) / maxRevenue) * 100 : 0;
                    return (
                      <div key={index} className="flex-1 flex flex-col items-center group relative">
                        <div 
                          className="w-full bg-gradient-to-t from-[#d4af37] to-[#f4d03f] rounded-t transition-all hover:opacity-80 cursor-pointer"
                          style={{ height: `${height}%`, minHeight: day.revenue > 0 ? '4px' : '0' }}
                        />
                        <span className="text-[9px] text-zinc-400 mt-2 -rotate-45 origin-left whitespace-nowrap">
                          {day.date?.slice(5)}
                        </span>
                        {/* Tooltip */}
                        <div className="absolute bottom-full mb-2 hidden group-hover:block bg-zinc-900 text-white text-xs p-2 rounded whitespace-nowrap z-10">
                          <p className="font-medium">{formatCurrency(day.revenue)}</p>
                          <p className="text-zinc-400">{day.orders} pedidos</p>
                        </div>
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

export default AnalyticsDashboard;
