import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Label } from '../components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Eye, EyeOff } from 'lucide-react';

export const LoginPage = () => {
  const navigate = useNavigate();
  const { login, register } = useApp();
  const [tab, setTab] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [registerData, setRegisterData] = useState({ 
    name: '', 
    email: '', 
    phone: '',
    password: '', 
    confirmPassword: '' 
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      await login(loginData.email, loginData.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.detail || 'Credenciais inválidas');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    if (registerData.password !== registerData.confirmPassword) {
      setError('As senhas não coincidem');
      return;
    }

    if (registerData.password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres');
      return;
    }

    setLoading(true);
    
    try {
      await register({
        name: registerData.name,
        email: registerData.email,
        phone: registerData.phone,
        password: registerData.password
      });
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.detail || 'Erro ao criar conta');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="pt-20 md:pt-24 min-h-screen flex" data-testid="login-page">
      {/* Image Side */}
      <div className="hidden lg:block lg:w-1/2 relative">
        <img
          src="https://images.pexels.com/photos/4483620/pexels-photo-4483620.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=1080&w=1920"
          alt="Luxury perfume"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
          <div className="text-center text-white px-12">
            <h2 className="font-serif text-4xl mb-4">Bem-vindo</h2>
            <p className="text-white/80">
              Faça parte da nossa comunidade e tenha acesso a ofertas exclusivas.
            </p>
          </div>
        </div>
      </div>

      {/* Form Side */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-md">
          <Link to="/" className="font-serif text-2xl block text-center mb-8">
            IMPORTSEVERYTIME
          </Link>

          <Tabs value={tab} onValueChange={setTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 rounded-none">
              <TabsTrigger value="login" className="rounded-none" data-testid="login-tab">
                Entrar
              </TabsTrigger>
              <TabsTrigger value="register" className="rounded-none" data-testid="register-tab">
                Criar Conta
              </TabsTrigger>
            </TabsList>

            {error && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-600 text-sm">
                {error}
              </div>
            )}

            {/* Login Form */}
            <TabsContent value="login" className="mt-6">
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <Label htmlFor="login-email" className="text-xs uppercase tracking-wider">
                    E-mail
                  </Label>
                  <Input
                    id="login-email"
                    type="email"
                    value={loginData.email}
                    onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                    className="rounded-none mt-1"
                    required
                    data-testid="login-email"
                  />
                </div>
                <div>
                  <Label htmlFor="login-password" className="text-xs uppercase tracking-wider">
                    Senha
                  </Label>
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={loginData.password}
                      onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                      className="rounded-none mt-1 pr-10"
                      required
                      data-testid="login-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <Button
                  type="submit"
                  className="w-full rounded-none h-12 bg-zinc-900 hover:bg-zinc-800"
                  disabled={loading}
                  data-testid="login-submit"
                >
                  {loading ? 'Entrando...' : 'Entrar'}
                </Button>
              </form>
            </TabsContent>

            {/* Register Form */}
            <TabsContent value="register" className="mt-6">
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <Label htmlFor="register-name" className="text-xs uppercase tracking-wider">
                    Nome Completo
                  </Label>
                  <Input
                    id="register-name"
                    type="text"
                    value={registerData.name}
                    onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })}
                    className="rounded-none mt-1"
                    required
                    data-testid="register-name"
                  />
                </div>
                <div>
                  <Label htmlFor="register-email" className="text-xs uppercase tracking-wider">
                    E-mail
                  </Label>
                  <Input
                    id="register-email"
                    type="email"
                    value={registerData.email}
                    onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                    className="rounded-none mt-1"
                    required
                    data-testid="register-email"
                  />
                </div>
                <div>
                  <Label htmlFor="register-phone" className="text-xs uppercase tracking-wider">
                    Telefone
                  </Label>
                  <Input
                    id="register-phone"
                    type="tel"
                    value={registerData.phone}
                    onChange={(e) => setRegisterData({ ...registerData, phone: e.target.value })}
                    className="rounded-none mt-1"
                    placeholder="(00) 00000-0000"
                    data-testid="register-phone"
                  />
                </div>
                <div>
                  <Label htmlFor="register-password" className="text-xs uppercase tracking-wider">
                    Senha
                  </Label>
                  <Input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    value={registerData.password}
                    onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                    className="rounded-none mt-1"
                    required
                    minLength={6}
                    data-testid="register-password"
                  />
                </div>
                <div>
                  <Label htmlFor="register-confirm" className="text-xs uppercase tracking-wider">
                    Confirmar Senha
                  </Label>
                  <Input
                    id="register-confirm"
                    type={showPassword ? 'text' : 'password'}
                    value={registerData.confirmPassword}
                    onChange={(e) => setRegisterData({ ...registerData, confirmPassword: e.target.value })}
                    className="rounded-none mt-1"
                    required
                    data-testid="register-confirm-password"
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full rounded-none h-12 bg-zinc-900 hover:bg-zinc-800"
                  disabled={loading}
                  data-testid="register-submit"
                >
                  {loading ? 'Criando conta...' : 'Criar Conta'}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <p className="text-xs text-zinc-500 text-center mt-6">
            Ao criar uma conta, você concorda com nossos termos de serviço e política de privacidade.
          </p>
        </div>
      </div>
    </main>
  );
};

export default LoginPage;
