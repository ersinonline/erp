import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { CompanyProvider } from './contexts/CompanyContext';
import PrivateRoute from './components/PrivateRoute';
import MainLayout from './layouts/MainLayout';
import Login from './pages/Login';
import CreateCompany from './pages/CreateCompany';
import Dashboard from './pages/Dashboard';
import Pos from './pages/Pos';
import Products from './pages/Products';
import Orders from './pages/Orders';
import Finance from './pages/Finance';
import Invoices from './pages/Invoices';
import BankAccounts from './pages/BankAccounts';

function App() {
  return (
    <AuthProvider>
      <CompanyProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/create-company" element={<CreateCompany />} />

            {/* Protected Routes */}
            <Route element={<PrivateRoute />}>
               <Route element={<MainLayout />}>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/pos" element={<Pos />} />
                  <Route path="/products" element={<Products />} />
                  <Route path="/orders" element={<Orders />} />
                  <Route path="/finance" element={<Finance />} />
                  <Route path="/bank-accounts" element={<BankAccounts />} />
                  <Route path="/invoices" element={<Invoices />} />
               </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </Router>
      </CompanyProvider>
    </AuthProvider>
  );
}

export default App;
