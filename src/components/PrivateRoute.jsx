import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useCompany } from '../contexts/CompanyContext';

export default function PrivateRoute() {
  const { currentUser } = useAuth();
  const { companyId, loading } = useCompany();

  if (loading) {
    return <div className="flex h-screen items-center justify-center">Yükleniyor...</div>;
  }

  if (!currentUser) {
    return <Navigate to="/login" />;
  }

  if (!companyId) {
    // User is logged in but has no company associated
    return <Navigate to="/create-company" />;
  }

  return <Outlet />;
}
