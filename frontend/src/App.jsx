import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { UIProvider } from './context/UIContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';

import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { PanelPage } from './pages/PanelPage';
import { ProductosPage } from './pages/ProductosPage';
import { ExistenciasPage } from './pages/ExistenciasPage';
import { VentasPage } from './pages/VentasPage';
import { ComprasPage } from './pages/ComprasPage';
import { ReporteComprasPage } from './pages/ReporteComprasPage';
import { EmpleadosPage } from './pages/EmpleadosPage';
import { PerfilPage } from './pages/PerfilPage';

const ADMINS = ['ADMC', 'ADMS'];

function App() {
  return (
    <UIProvider>
      <AuthProvider>
        <Router>
          <div className="flex min-h-screen flex-col">
            <Navbar />

            <main className="flex-1">
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />

                <Route element={<ProtectedRoute />}>
                  <Route path="/panel" element={<PanelPage />} />
                  <Route path="/productos" element={<ProductosPage />} />
                  <Route path="/productos/existencias" element={<ExistenciasPage />} />
                  <Route path="/ventas" element={<VentasPage />} />
                  <Route path="/perfil" element={<PerfilPage />} />
                </Route>

                <Route element={<ProtectedRoute roles={ADMINS} />}>
                  <Route path="/compras" element={<ComprasPage />} />
                  <Route path="/compras/reporte" element={<ReporteComprasPage />} />
                  <Route path="/empleados" element={<EmpleadosPage />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>

            <Footer />
          </div>
        </Router>
      </AuthProvider>
    </UIProvider>
  );
}

export default App;
