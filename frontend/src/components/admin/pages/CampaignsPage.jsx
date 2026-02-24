import React, { useState, useEffect } from 'react';
import { adminApi } from '../../../lib/api';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Textarea } from '../../ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { 
  Plus, 
  Send, 
  Mail, 
  Users, 
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  Copy,
  Sparkles
} from 'lucide-react';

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
  const [previewCampaign, setPreviewCampaign] = useState(null);
  const [activeTab, setActiveTab] = useState('edit');

  const fetchCampaigns = async () => {
    try {
      const res = await adminApi.getCampaigns();
      setCampaigns(res.data || []);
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
    if (!newCampaign.name || !newCampaign.subject || !newCampaign.html_content) {
      alert('Preencha todos os campos obrigatorios');
      return;
    }
    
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
    if (!confirm('Tem certeza que deseja enviar esta campanha? Esta acao nao pode ser desfeita.')) {
      return;
    }
    
    setSending(id);
    try {
      const res = await adminApi.sendCampaign(id);
      alert(`Campanha enviada! ${res.data.total_sent} emails enviados de ${res.data.total_recipients}.`);
      fetchCampaigns();
    } catch (error) {
      console.error('Error sending campaign:', error);
      alert(error.response?.data?.detail || 'Erro ao enviar campanha');
    } finally {
      setSending(null);
    }
  };

  const applyTemplate = (templateId) => {
    const templates = {
      welcome: {
        subject: 'Bem-vindo a Imports Every Time!',
        html_content: `
<div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; padding: 20px 0; border-bottom: 2px solid #d4af37;">
    <h1 style="color: #d4af37; margin: 0;">IMPORTS EVERY TIME</h1>
  </div>
  
  <div style="padding: 30px 0;">
    <h2 style="color: #333;">Bem-vindo ao mundo das fragancias de luxo!</h2>
    
    <p style="color: #666; line-height: 1.6;">
      Obrigado por se juntar a nossa comunidade exclusiva de amantes de perfumes.
      Preparamos uma experiencia unica para voce descobrir as melhores fragancias do mundo.
    </p>
    
    <p style="color: #666; line-height: 1.6;">
      Como boas-vindas, oferecemos <strong>10% de desconto</strong> na sua primeira compra.
      Use o cupom: <strong style="color: #d4af37;">BEMVINDO10</strong>
    </p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="https://importseverytime.com" style="background: #d4af37; color: #000; padding: 15px 40px; text-decoration: none; font-weight: bold; display: inline-block;">
        EXPLORAR PERFUMES
      </a>
    </div>
  </div>
  
  <div style="border-top: 1px solid #eee; padding-top: 20px; text-align: center; color: #999; font-size: 12px;">
    <p>Imports Every Time - Perfumes de Luxo</p>
  </div>
</div>`
      },
      promo: {
        subject: 'Promocao Exclusiva - Ate 30% OFF',
        html_content: `
<div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; padding: 20px 0; border-bottom: 2px solid #d4af37;">
    <h1 style="color: #d4af37; margin: 0;">IMPORTS EVERY TIME</h1>
  </div>
  
  <div style="padding: 30px 0; text-align: center;">
    <h2 style="color: #333; font-size: 28px;">PROMOCAO EXCLUSIVA</h2>
    <p style="font-size: 48px; color: #d4af37; margin: 20px 0; font-weight: bold;">ATE 30% OFF</p>
    
    <p style="color: #666; line-height: 1.6;">
      Por tempo limitado, aproveite descontos incriveis em perfumes selecionados.
      Fragancias importadas com precos que voce nunca viu!
    </p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="https://importseverytime.com/promocoes" style="background: #d4af37; color: #000; padding: 15px 40px; text-decoration: none; font-weight: bold; display: inline-block;">
        VER PROMOCOES
      </a>
    </div>
    
    <p style="color: #999; font-size: 12px;">
      *Promocao valida enquanto durarem os estoques
    </p>
  </div>
  
  <div style="border-top: 1px solid #eee; padding-top: 20px; text-align: center; color: #999; font-size: 12px;">
    <p>Imports Every Time - Perfumes de Luxo</p>
  </div>
</div>`
      },
      newArrivals: {
        subject: 'Novidades - Lancamentos Exclusivos',
        html_content: `
<div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; padding: 20px 0; border-bottom: 2px solid #d4af37;">
    <h1 style="color: #d4af37; margin: 0;">IMPORTS EVERY TIME</h1>
  </div>
  
  <div style="padding: 30px 0;">
    <h2 style="color: #333; text-align: center;">NOVIDADES CHEGARAM!</h2>
    
    <p style="color: #666; line-height: 1.6; text-align: center;">
      Descubra os lancamentos mais esperados do mundo da perfumaria.
      Fragancias exclusivas que acabaram de chegar em nossa colecao.
    </p>
    
    <div style="background: #f5f5f5; padding: 20px; margin: 20px 0;">
      <h3 style="color: #333; margin-top: 0;">Destaques:</h3>
      <ul style="color: #666; line-height: 2;">
        <li>Novas fragancias de grife</li>
        <li>Edicoes limitadas</li>
        <li>Perfumes nicho exclusivos</li>
      </ul>
    </div>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="https://importseverytime.com/novidades" style="background: #d4af37; color: #000; padding: 15px 40px; text-decoration: none; font-weight: bold; display: inline-block;">
        VER NOVIDADES
      </a>
    </div>
  </div>
  
  <div style="border-top: 1px solid #eee; padding-top: 20px; text-align: center; color: #999; font-size: 12px;">
    <p>Imports Every Time - Perfumes de Luxo</p>
  </div>
</div>`
      }
    };

    const template = templates[templateId];
    if (template) {
      setNewCampaign({
        ...newCampaign,
        subject: template.subject,
        html_content: template.html_content
      });
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      draft: { color: 'bg-zinc-100 text-zinc-600', icon: Clock, label: 'Rascunho' },
      scheduled: { color: 'bg-blue-100 text-blue-600', icon: Clock, label: 'Agendada' },
      sent: { color: 'bg-green-100 text-green-600', icon: CheckCircle, label: 'Enviada' },
      cancelled: { color: 'bg-red-100 text-red-600', icon: XCircle, label: 'Cancelada' }
    };
    const badge = badges[status] || badges.draft;
    const Icon = badge.icon;
    
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs rounded ${badge.color}`}>
        <Icon className="w-3 h-3" />
        {badge.label}
      </span>
    );
  };

  if (loading) return <div className="p-6">Carregando...</div>;

  return (
    <div className="p-6" data-testid="admin-campaigns">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-serif text-2xl">Campanhas de Email</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Crie e envie campanhas para sua base de leads e clientes
          </p>
        </div>
        <Button 
          className="rounded-none"
          onClick={() => setShowCreate(true)}
        >
          <Plus className="w-4 h-4 mr-2" />
          Nova Campanha
        </Button>
      </div>

      {/* Stats */}
      <div className="grid md:grid-cols-4 gap-4 mb-6">
        <Card className="rounded-none">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <Mail className="w-4 h-4 text-zinc-400" />
              <p className="text-xs text-zinc-500">Total de Campanhas</p>
            </div>
            <p className="text-2xl font-bold">{campaigns.length}</p>
          </CardContent>
        </Card>
        <Card className="rounded-none">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <Send className="w-4 h-4 text-green-500" />
              <p className="text-xs text-zinc-500">Enviadas</p>
            </div>
            <p className="text-2xl font-bold text-green-600">
              {campaigns.filter(c => c.status === 'sent').length}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-none">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <Users className="w-4 h-4 text-blue-500" />
              <p className="text-xs text-zinc-500">Total Enviados</p>
            </div>
            <p className="text-2xl font-bold text-blue-600">
              {campaigns.reduce((sum, c) => sum + (c.total_sent || 0), 0)}
            </p>
          </CardContent>
        </Card>
        <Card className="rounded-none">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="w-4 h-4 text-orange-500" />
              <p className="text-xs text-zinc-500">Rascunhos</p>
            </div>
            <p className="text-2xl font-bold text-orange-600">
              {campaigns.filter(c => c.status === 'draft').length}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Campaigns Table */}
      <Card className="rounded-none">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campanha</TableHead>
                <TableHead>Assunto</TableHead>
                <TableHead>Publico</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Enviados</TableHead>
                <TableHead>Data</TableHead>
                <TableHead className="w-24">Acoes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaigns.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-zinc-500">
                    <Mail className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>Nenhuma campanha criada</p>
                    <p className="text-xs mt-1">Crie sua primeira campanha de email marketing</p>
                  </TableCell>
                </TableRow>
              ) : (
                campaigns.map((campaign) => (
                  <TableRow key={campaign.id}>
                    <TableCell className="font-medium">{campaign.name}</TableCell>
                    <TableCell className="max-w-[200px] truncate">{campaign.subject}</TableCell>
                    <TableCell className="capitalize">{campaign.target_audience}</TableCell>
                    <TableCell>{getStatusBadge(campaign.status)}</TableCell>
                    <TableCell>
                      {campaign.total_sent || 0} / {campaign.total_recipients || '-'}
                    </TableCell>
                    <TableCell className="text-sm text-zinc-500">
                      {campaign.sent_at 
                        ? new Date(campaign.sent_at).toLocaleDateString('pt-BR')
                        : new Date(campaign.created_at).toLocaleDateString('pt-BR')
                      }
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button 
                          size="sm" 
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          onClick={() => setPreviewCampaign(campaign)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        {campaign.status === 'draft' && (
                          <Button 
                            size="sm" 
                            variant="ghost"
                            className="h-8 w-8 p-0 text-green-600"
                            onClick={() => handleSend(campaign.id)}
                            disabled={sending === campaign.id}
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

      {/* Create Campaign Modal */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nova Campanha de Email</DialogTitle>
            <DialogDescription>
              Crie uma campanha para enviar para seus leads e clientes
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs uppercase tracking-wider">Nome da Campanha *</Label>
                <Input 
                  value={newCampaign.name}
                  onChange={(e) => setNewCampaign({ ...newCampaign, name: e.target.value })}
                  className="rounded-none mt-1"
                  placeholder="Ex: Black Friday 2024"
                  required
                />
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wider">Publico Alvo</Label>
                <Select 
                  value={newCampaign.target_audience} 
                  onValueChange={(v) => setNewCampaign({ ...newCampaign, target_audience: v })}
                >
                  <SelectTrigger className="rounded-none mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos (Leads + Clientes)</SelectItem>
                    <SelectItem value="leads">Apenas Leads</SelectItem>
                    <SelectItem value="customers">Apenas Clientes</SelectItem>
                    <SelectItem value="newsletter">Inscritos na Newsletter</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-xs uppercase tracking-wider">Assunto do Email *</Label>
              <Input 
                value={newCampaign.subject}
                onChange={(e) => setNewCampaign({ ...newCampaign, subject: e.target.value })}
                className="rounded-none mt-1"
                placeholder="Ex: Promocao Exclusiva - Ate 50% OFF"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-xs uppercase tracking-wider">Templates Prontos</Label>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  className="rounded-none"
                  onClick={() => applyTemplate('welcome')}
                >
                  <Sparkles className="w-3 h-3 mr-1" />
                  Boas-vindas
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  className="rounded-none"
                  onClick={() => applyTemplate('promo')}
                >
                  <Sparkles className="w-3 h-3 mr-1" />
                  Promocao
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  className="rounded-none"
                  onClick={() => applyTemplate('newArrivals')}
                >
                  <Sparkles className="w-3 h-3 mr-1" />
                  Novidades
                </Button>
              </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="rounded-none">
                <TabsTrigger value="edit" className="rounded-none">Editar HTML</TabsTrigger>
                <TabsTrigger value="preview" className="rounded-none">Visualizar</TabsTrigger>
              </TabsList>
              
              <TabsContent value="edit">
                <Textarea 
                  value={newCampaign.html_content}
                  onChange={(e) => setNewCampaign({ ...newCampaign, html_content: e.target.value })}
                  className="rounded-none font-mono text-sm min-h-[400px]"
                  placeholder="Cole aqui o HTML do seu email..."
                  required
                />
              </TabsContent>
              
              <TabsContent value="preview">
                <div className="border p-4 min-h-[400px] bg-white">
                  {newCampaign.html_content ? (
                    <div dangerouslySetInnerHTML={{ __html: newCampaign.html_content }} />
                  ) : (
                    <p className="text-zinc-400 text-center py-20">
                      Digite o HTML para visualizar
                    </p>
                  )}
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex gap-3 pt-4">
              <Button type="submit" className="rounded-none flex-1">
                Criar Campanha
              </Button>
              <Button 
                type="button" 
                variant="outline" 
                className="rounded-none"
                onClick={() => setShowCreate(false)}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Preview Campaign Modal */}
      <Dialog open={!!previewCampaign} onOpenChange={() => setPreviewCampaign(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{previewCampaign?.name}</DialogTitle>
            <DialogDescription>
              Assunto: {previewCampaign?.subject}
            </DialogDescription>
          </DialogHeader>
          
          {previewCampaign && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-zinc-500">Status</p>
                  <p>{getStatusBadge(previewCampaign.status)}</p>
                </div>
                <div>
                  <p className="text-zinc-500">Publico</p>
                  <p className="capitalize">{previewCampaign.target_audience}</p>
                </div>
                <div>
                  <p className="text-zinc-500">Enviados</p>
                  <p>{previewCampaign.total_sent || 0} emails</p>
                </div>
              </div>
              
              <div className="border p-4 bg-white">
                <div dangerouslySetInnerHTML={{ __html: previewCampaign.html_content }} />
              </div>
              
              {previewCampaign.status === 'draft' && (
                <Button 
                  className="w-full rounded-none bg-green-600 hover:bg-green-700"
                  onClick={() => {
                    handleSend(previewCampaign.id);
                    setPreviewCampaign(null);
                  }}
                  disabled={sending === previewCampaign.id}
                >
                  <Send className="w-4 h-4 mr-2" />
                  Enviar Campanha
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CampaignsPage;
