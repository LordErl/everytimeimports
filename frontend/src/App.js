import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import { CompareProvider } from "./context/CompareContext";
import { Navbar } from "./components/custom/Navbar";
import { Footer } from "./components/custom/Footer";
import { CartDrawer } from "./components/custom/CartDrawer";
import { Chatbot } from "./components/custom/Chatbot";
import { CompareBar } from "./components/custom/CompareBar";
import { Toaster } from "./components/ui/sonner";

// Pages
import HomePage from "./pages/HomePage";
import CatalogPage from "./pages/CatalogPage";
import ProductPage from "./pages/ProductPage";
import LoginPage from "./pages/LoginPage";
import AdminPage from "./pages/AdminPage";
import ComparePage from "./pages/ComparePage";
import OrderTrackingPage from "./pages/OrderTrackingPage";
import CheckoutPage from "./pages/CheckoutPage";
import ProfilePage from "./pages/ProfilePage";

// Layout wrapper for public pages
const PublicLayout = ({ children }) => (
  <>
    <Navbar />
    {children}
    <Footer />
    <CartDrawer />
    <Chatbot />
    <CompareBar />
  </>
);

function App() {
  return (
    <AppProvider>
      <CompareProvider>
        <div className="App">
          <Toaster position="top-right" />
          <BrowserRouter>
            <Routes>
              {/* Admin Routes - No public layout */}
              <Route path="/admin/*" element={<AdminPage />} />

              {/* Public Routes */}
              <Route
                path="/"
                element={
                  <PublicLayout>
                    <HomePage />
                  </PublicLayout>
                }
              />
              <Route
                path="/catalogo"
                element={
                  <PublicLayout>
                    <CatalogPage />
                  </PublicLayout>
                }
              />
              <Route
                path="/produto/:id"
                element={
                  <PublicLayout>
                    <ProductPage />
                  </PublicLayout>
                }
              />
              <Route
                path="/comparar"
                element={
                  <PublicLayout>
                    <ComparePage />
                  </PublicLayout>
                }
              />
              <Route
                path="/pedido/:orderId"
                element={
                  <PublicLayout>
                    <OrderTrackingPage />
                  </PublicLayout>
                }
              />
              <Route
                path="/rastrear"
                element={
                  <PublicLayout>
                    <OrderTrackingPage />
                  </PublicLayout>
                }
              />
              <Route
                path="/checkout"
                element={
                  <PublicLayout>
                    <CheckoutPage />
                  </PublicLayout>
                }
              />
              <Route
                path="/perfil"
                element={
                  <PublicLayout>
                    <ProfilePage />
                  </PublicLayout>
                }
              />
              <Route path="/login" element={<LoginPage />} />
            </Routes>
          </BrowserRouter>
        </div>
      </CompareProvider>
    </AppProvider>
  );
}

export default App;
