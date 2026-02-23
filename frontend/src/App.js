import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import { Navbar } from "./components/custom/Navbar";
import { Footer } from "./components/custom/Footer";
import { CartDrawer } from "./components/custom/CartDrawer";
import { Chatbot } from "./components/custom/Chatbot";
import { Toaster } from "./components/ui/sonner";

// Pages
import HomePage from "./pages/HomePage";
import CatalogPage from "./pages/CatalogPage";
import ProductPage from "./pages/ProductPage";
import LoginPage from "./pages/LoginPage";
import AdminPage from "./pages/AdminPage";

// Layout wrapper for public pages
const PublicLayout = ({ children }) => (
  <>
    <Navbar />
    {children}
    <Footer />
    <CartDrawer />
    <Chatbot />
  </>
);

function App() {
  return (
    <AppProvider>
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
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </BrowserRouter>
      </div>
    </AppProvider>
  );
}

export default App;
