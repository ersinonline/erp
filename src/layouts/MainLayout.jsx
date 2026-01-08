import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useCompany } from '../contexts/CompanyContext';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Store,
  Wallet,
  Receipt,
  LogOut,
  Menu
} from 'lucide-react';
import { auth } from '../firebase';

export default function MainLayout() {
  const { currentUser } = useAuth();
  const { companyData } = useCompany();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = React.useState(true);

  const handleLogout = async () => {
    try {
      await auth.signOut();
      navigate('/login');
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };

  const navItems = [
    { to: "/", icon: LayoutDashboard, label: "Dashboard" },
    { to: "/pos", icon: Store, label: "Kasa / POS" },
    { to: "/products", icon: Package, label: "Ürünler" },
    { to: "/orders", icon: ShoppingCart, label: "Siparişler" },
    { to: "/finance", icon: Wallet, label: "Gelir / Gider" },
    { to: "/bank-accounts", icon: Wallet, label: "Banka Hesapları" },
    { to: "/invoices", icon: Receipt, label: "Faturalar" },
  ];

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className={`bg-white border-r border-gray-200 transition-all duration-300 ${sidebarOpen ? 'w-64' : 'w-20'}`}>
        <div className="p-4 flex items-center justify-between h-16 border-b border-gray-200">
          {sidebarOpen ? <h1 className="font-bold text-xl text-indigo-600 truncate">{companyData?.name || 'SaaS Panel'}</h1> : <h1 className="font-bold text-xl text-indigo-600 mx-auto">S</h1>}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-1 hover:bg-gray-100 rounded">
            <Menu size={20} />
          </button>
        </div>
        <nav className="p-4 space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center p-3 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-600'
                    : 'text-gray-600 hover:bg-gray-100'
                }`
              }
            >
              <item.icon size={20} />
              {sidebarOpen && <span className="ml-3 font-medium">{item.label}</span>}
            </NavLink>
          ))}

          <button
            onClick={handleLogout}
            className="w-full flex items-center p-3 rounded-lg text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors mt-8"
          >
            <LogOut size={20} />
            {sidebarOpen && <span className="ml-3 font-medium">Çıkış Yap</span>}
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8">
           <div className="text-gray-500 text-sm">
             Hoşgeldin, <span className="font-semibold text-gray-800">{currentUser?.email}</span>
           </div>
           {/* Placeholder for top actions */}
        </header>
        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
