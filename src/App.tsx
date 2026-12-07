/* Main App Component - Handles routing (using react-router-dom), query client and other providers - use this file to add all routes */
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider } from '@/hooks/use-auth'

import Layout from './components/Layout'
import Index from './pages/Index'
import NotFound from './pages/NotFound'
import SearchPage from './pages/Search'
import LoginPage from './pages/Login'
import RegisterPage from './pages/Register'
import ForgotPasswordPage from './pages/ForgotPassword'
import VerifyEmailPage from './pages/VerifyEmail'
import ResetPasswordPage from './pages/ResetPassword'
import PublishInterestPage from './pages/PublishInterest'
import PublishPropertyPage from './pages/PublishProperty'
import BuyerDashboard from './pages/BuyerDashboard'
import BrokerDashboard from './pages/BrokerDashboard'
import ViewPresentationPage from './pages/ViewPresentation'
import ChatPage from './pages/Conversas'
import AdminDashboard from './pages/AdminDashboard'
import ProfilePage from './pages/Profile'
import PrivacyPage from './pages/Privacy'
import TermsPage from './pages/Terms'
import OptOutPage from './pages/OptOut'
import ConsultarCorretorPage from './pages/ConsultarCorretor'

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Index />} />
            <Route path="/buscar" element={<SearchPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/cadastro" element={<RegisterPage />} />
            <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
            {/* Aliases para os links padrão do PocketBase nos e-mails (funcionam em qualquer domínio) */}
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verificar-email" element={<VerifyEmailPage />} />
            <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
            <Route path="/perfil" element={<ProfilePage />} />
            <Route path="/publicar-interesse" element={<PublishInterestPage />} />
            <Route path="/publicar-imovel" element={<PublishPropertyPage />} />
            <Route path="/painel-interessado" element={<BuyerDashboard />} />
            <Route path="/painel-corretor" element={<BrokerDashboard />} />
            <Route path="/apresentacao/:id" element={<ViewPresentationPage />} />
            <Route path="/conversas" element={<ChatPage />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/privacidade" element={<PrivacyPage />} />
            <Route path="/termos" element={<TermsPage />} />
            <Route path="/descadastrar" element={<OptOutPage />} />
            <Route path="/consultar-corretor" element={<ConsultarCorretorPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </TooltipProvider>
    </AuthProvider>
  </BrowserRouter>
)

export default App
