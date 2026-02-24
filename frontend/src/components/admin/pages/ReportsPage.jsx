import React, { useState, useEffect } from 'react';
import { adminApi } from '../../../lib/api';
import { Button } from '../../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { 
  Download,
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingCart,
  Users,
  Target,
  CreditCard,
  Calendar,
  BarChart3,
  PieChart
} from 'lucide-react';

const ReportsPage = () => {
  const [salesReport, setSalesReport] = useState(null);
  const [leadsReport, setLeadsReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('month');
  const [activeTab, setActiveTab] = useState('sales');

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

  const formatCurrency = (value) => {
    return `R$ ${(value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
  };

  const exportToCSV = (data, filename) => {
    if (!data || data.length === 0) {
      alert('Nenhum dado para exportar');
      return;
    }
    
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(h => `"${row[h] || ''}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}_${period}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const getPeriodLabel = () => {
    const labels = {
      day: 'Hoje',
      week: 'Ultima Semana',
      month: 'Este Mes',
      quarter: 'Este Trimestre',
      year: 'Este Ano'
    };
    return labels[period] || period;
  };

  if (loading) return <div className="p-6">Carregando...</div>;

  return (
    <div className="p-6" data-testid="admin-reports">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-serif text-2xl">Relatorios</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Analise detalhada do desempenho da loja
          </p>
        </div>
        <div className="flex gap-2">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-40 rounded-none">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="day">Hoje</SelectItem>
              <SelectItem value="week">Ultima Semana</SelectItem>
              <SelectItem value="month">Este Mes</SelectItem>
              <SelectItem value="quarter">Este Trimestre</SelectItem>
              <SelectItem value="year">Este Ano</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="rounded-none mb-6">
          <TabsTrigger value="sales" className="rounded-none">
            <DollarSign className="w-4 h-4 mr-2" />
            Vendas
          </TabsTrigger>
          <TabsTrigger value="leads" className="rounded-none">
            <Users className="w-4 h-4 mr-2" />
            Leads
          </TabsTrigger>
          <TabsTrigger value="products" className="rounded-none">
            <BarChart3 className="w-4 h-4 mr-2" />
            Produtos
          </TabsTrigger>
          <TabsTrigger value="payments" className="rounded-none">
            <CreditCard className="w-4 h-4 mr-2" />
            Pagamentos
          </TabsTrigger>
        </TabsList>

        {/* Sales Tab */}
        <TabsContent value="sales">
          {salesReport && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid md:grid-cols-4 gap-4">
                <Card className="rounded-none border-l-4 border-l-emerald-500">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-zinc-500 flex items-center gap-2">
                      <DollarSign className="w-4 h-4" />
                      Receita Total
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-emerald-600">
                      {formatCurrency(salesReport.summary?.total_revenue)}
                    </p>
                    <p className="text-xs text-zinc-500 mt-1">{getPeriodLabel()}</p>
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
                    <p className="text-3xl font-bold text-blue-600">
                      {salesReport.summary?.total_orders || 0}
                    </p>
                    <p className="text-xs text-zinc-500 mt-1">{getPeriodLabel()}</p>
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
                    <p className="text-3xl font-bold text-purple-600">
                      {formatCurrency(salesReport.summary?.avg_order_value)}
                    </p>
                    <p className="text-xs text-zinc-500 mt-1">{getPeriodLabel()}</p>
                  </CardContent>
                </Card>
                
                <Card className="rounded-none border-l-4 border-l-orange-500">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-zinc-500 flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      Pedidos Pagos
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-orange-600">
                      {salesReport.summary?.paid_orders || 0}
                    </p>
                    <p className="text-xs text-zinc-500 mt-1">{getPeriodLabel()}</p>
                  </CardContent>
                </Card>
              </div>

              {/* Orders by Status */}
              {salesReport.by_status && salesReport.by_status.length > 0 && (
                <Card className="rounded-none">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <PieChart className="w-5 h-5" />
                      Pedidos por Status
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-6 gap-4">
                      {salesReport.by_status.map((status) => {
                        const statusColors = {
                          pending: 'bg-yellow-100 text-yellow-800',
                          awaiting_payment: 'bg-orange-100 text-orange-800',
                          paid: 'bg-green-100 text-green-800',
                          processing: 'bg-blue-100 text-blue-800',
                          shipped: 'bg-purple-100 text-purple-800',
                          delivered: 'bg-emerald-100 text-emerald-800',
                          cancelled: 'bg-red-100 text-red-800'
                        };
                        const statusLabels = {
                          pending: 'Pendente',
                          awaiting_payment: 'Aguard. Pgto',
                          paid: 'Pago',
                          processing: 'Processando',
                          shipped: 'Enviado',
                          delivered: 'Entregue',
                          cancelled: 'Cancelado'
                        };
                        
                        return (
                          <div 
                            key={status.status} 
                            className={`p-4 rounded text-center ${statusColors[status.status] || 'bg-zinc-100'}`}
                          >
                            <p className="text-2xl font-bold">{status.count}</p>
                            <p className="text-xs mt-1">{statusLabels[status.status] || status.status}</p>
                            <p className="text-xs opacity-75">{formatCurrency(status.total)}</p>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Daily Sales */}
              {salesReport.by_day && salesReport.by_day.length > 0 && (
                <Card className="rounded-none">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Vendas Diarias</CardTitle>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="rounded-none"
                      onClick={() => exportToCSV(salesReport.by_day, 'vendas_diarias')}
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Exportar CSV
                    </Button>
                  </CardHeader>
                  <CardContent>
                    <div className="h-64 flex items-end gap-1 border-b border-l border-zinc-200 p-4">
                      {salesReport.by_day.map((day, index) => {
                        const maxRevenue = Math.max(...salesReport.by_day.map(d => d.revenue || 0));
                        const height = maxRevenue > 0 ? ((day.revenue || 0) / maxRevenue) * 100 : 0;
                        return (
                          <div key={index} className="flex-1 flex flex-col items-center group relative">
                            <div 
                              className="w-full bg-gradient-to-t from-emerald-500 to-emerald-400 rounded-t transition-all hover:opacity-80 cursor-pointer"
                              style={{ height: `${height}%`, minHeight: day.revenue > 0 ? '4px' : '0' }}
                            />
                            <span className="text-[9px] text-zinc-400 mt-2 -rotate-45 origin-left whitespace-nowrap">
                              {day.date?.slice(5)}
                            </span>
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
            </div>
          )}
        </TabsContent>

        {/* Leads Tab */}
        <TabsContent value="leads">
          {leadsReport && (
            <div className="space-y-6">
              <div className="grid md:grid-cols-4 gap-4">
                <Card className="rounded-none border-l-4 border-l-blue-500">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-zinc-500">Total de Leads</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-blue-600">
                      {leadsReport.summary?.total_leads || 0}
                    </p>
                  </CardContent>
                </Card>
                
                <Card className="rounded-none border-l-4 border-l-green-500">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-zinc-500">Novos no Periodo</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-green-600">
                      {leadsReport.summary?.new_leads || 0}
                    </p>
                  </CardContent>
                </Card>
                
                <Card className="rounded-none border-l-4 border-l-purple-500">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-zinc-500">Inscritos Newsletter</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-purple-600">
                      {leadsReport.summary?.subscribed || 0}
                    </p>
                  </CardContent>
                </Card>
                
                <Card className="rounded-none border-l-4 border-l-orange-500">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-zinc-500">Taxa de Conversao</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-orange-600">
                      {leadsReport.summary?.conversion_rate || 0}%
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Leads by Source */}
              {leadsReport.by_source && leadsReport.by_source.length > 0 && (
                <Card className="rounded-none">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Leads por Origem</CardTitle>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="rounded-none"
                      onClick={() => exportToCSV(leadsReport.by_source, 'leads_por_origem')}
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Exportar CSV
                    </Button>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {leadsReport.by_source.map((source) => {
                        const total = leadsReport.by_source.reduce((sum, s) => sum + s.count, 0);
                        const percentage = total > 0 ? (source.count / total * 100).toFixed(1) : 0;
                        
                        return (
                          <div key={source.source} className="flex items-center gap-4">
                            <div className="w-32 text-sm capitalize">{source.source || 'Direto'}</div>
                            <div className="flex-1 h-8 bg-zinc-100 rounded overflow-hidden">
                              <div 
                                className="h-full bg-blue-500 transition-all"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                            <div className="w-20 text-right text-sm font-medium">
                              {source.count} ({percentage}%)
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Daily Leads */}
              {leadsReport.by_day && leadsReport.by_day.length > 0 && (
                <Card className="rounded-none">
                  <CardHeader>
                    <CardTitle>Leads por Dia</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Data</TableHead>
                          <TableHead className="text-right">Novos Leads</TableHead>
                          <TableHead className="text-right">Inscritos</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {leadsReport.by_day.slice(0, 10).map((day, index) => (
                          <TableRow key={index}>
                            <TableCell>{day.date}</TableCell>
                            <TableCell className="text-right font-medium">{day.count}</TableCell>
                            <TableCell className="text-right">{day.subscribed || 0}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>

        {/* Products Tab */}
        <TabsContent value="products">
          {salesReport?.top_products && (
            <Card className="rounded-none">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Produtos Mais Vendidos</CardTitle>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="rounded-none"
                  onClick={() => exportToCSV(salesReport.top_products, 'produtos_mais_vendidos')}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Exportar CSV
                </Button>
              </CardHeader>
              <CardContent>
                {salesReport.top_products.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>#</TableHead>
                        <TableHead>Produto</TableHead>
                        <TableHead className="text-right">Quantidade</TableHead>
                        <TableHead className="text-right">Receita</TableHead>
                        <TableHead className="text-right">% do Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {salesReport.top_products.map((product, index) => {
                        const totalRevenue = salesReport.top_products.reduce((sum, p) => sum + (p.revenue || 0), 0);
                        const percentage = totalRevenue > 0 ? ((product.revenue || 0) / totalRevenue * 100).toFixed(1) : 0;
                        
                        return (
                          <TableRow key={product.id || index}>
                            <TableCell className="font-bold text-zinc-400">{index + 1}</TableCell>
                            <TableCell className="font-medium">{product.name}</TableCell>
                            <TableCell className="text-right">{product.quantity}</TableCell>
                            <TableCell className="text-right font-medium text-emerald-600">
                              {formatCurrency(product.revenue)}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-2">
                                <div className="w-16 h-2 bg-zinc-100 rounded overflow-hidden">
                                  <div 
                                    className="h-full bg-emerald-500"
                                    style={{ width: `${percentage}%` }}
                                  />
                                </div>
                                <span className="text-sm text-zinc-500">{percentage}%</span>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-center text-zinc-500 py-8">
                    Nenhuma venda no periodo selecionado
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Payments Tab */}
        <TabsContent value="payments">
          {salesReport?.by_payment_method && (
            <div className="space-y-6">
              <Card className="rounded-none">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Vendas por Forma de Pagamento</CardTitle>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="rounded-none"
                    onClick={() => exportToCSV(salesReport.by_payment_method, 'vendas_por_pagamento')}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Exportar CSV
                  </Button>
                </CardHeader>
                <CardContent>
                  {salesReport.by_payment_method.length > 0 ? (
                    <div className="grid md:grid-cols-2 gap-4">
                      {salesReport.by_payment_method.map((pm) => {
                        const methodLabels = {
                          pix: { label: 'PIX', color: 'border-l-emerald-500', icon: '⚡' },
                          credit_card: { label: 'Cartao de Credito', color: 'border-l-blue-500', icon: '💳' },
                          boleto: { label: 'Boleto', color: 'border-l-orange-500', icon: '📄' },
                          pending: { label: 'Pendente', color: 'border-l-zinc-400', icon: '⏳' }
                        };
                        const method = methodLabels[pm.method] || { label: pm.method || 'Outro', color: 'border-l-zinc-400', icon: '💰' };
                        
                        return (
                          <Card key={pm.method} className={`rounded-none border-l-4 ${method.color}`}>
                            <CardContent className="pt-4">
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="text-2xl mb-1">{method.icon}</p>
                                  <p className="font-medium">{method.label}</p>
                                  <p className="text-sm text-zinc-500">{pm.count} pedidos</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-2xl font-bold text-emerald-600">
                                    {formatCurrency(pm.total)}
                                  </p>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-center text-zinc-500 py-8">
                      Nenhum dado de pagamento no periodo
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ReportsPage;
