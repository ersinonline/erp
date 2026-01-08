import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, getDocs, query, where, orderBy, limit } from 'firebase/firestore';
import { useCompany } from '../contexts/CompanyContext';
import { TrendingUp, ShoppingCart, AlertTriangle, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { companyId, companyData } = useCompany();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
      totalSales: 0,
      todaySales: 0,
      totalExpense: 0,
      lowStockCount: 0,
  });
  const [recentSales, setRecentSales] = useState([]);
  const [topProducts, setTopProducts] = useState([]);

  useEffect(() => {
    if (companyId) fetchStats();
  }, [companyId]);

  const fetchStats = async () => {
      setLoading(true);
      const today = new Date().toISOString().split('T')[0];

      // 1. Fetch Sales
      const salesSnap = await getDocs(collection(db, `companies/${companyId}/sales`));
      const sales = salesSnap.docs.map(d => d.data());

      const totalSales = sales.reduce((acc, s) => acc + (s.totals?.grandTotal || 0), 0);
      const todaySales = sales
        .filter(s => s.createdAt?.toDate().toISOString().split('T')[0] === today) // Note: simple check, might depend on timezone
        .reduce((acc, s) => acc + (s.totals?.grandTotal || 0), 0);

      // 2. Fetch Expenses
      const expSnap = await getDocs(collection(db, `companies/${companyId}/expenses`));
      const totalExpense = expSnap.docs.reduce((acc, e) => acc + (e.data().amount || 0), 0);

      // 3. Products (Low Stock & Top Sellers)
      const prodSnap = await getDocs(collection(db, `companies/${companyId}/products`));
      const products = prodSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      const lowStockCount = products.filter(p => p.stock < 5).length;

      // Calculate Top Sellers from Sales
      const productSales = {};
      sales.forEach(sale => {
          sale.items.forEach(item => {
              if (item.productId) {
                  productSales[item.productId] = (productSales[item.productId] || 0) + item.qty;
              }
          });
      });

      const sortedProdIds = Object.keys(productSales).sort((a, b) => productSales[b] - productSales[a]).slice(0, 5);
      const topProds = sortedProdIds.map(id => {
          const p = products.find(prod => prod.id === id);
          return p ? { ...p, sold: productSales[id] } : null;
      }).filter(Boolean);

      setStats({ totalSales, todaySales, totalExpense, lowStockCount });
      setTopProducts(topProds);
      setRecentSales(sales.sort((a,b) => b.createdAt - a.createdAt).slice(0, 5));
      setLoading(false);
  };

  if (loading) return <div className="p-4">Yükleniyor...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Panel Özeti</h1>

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded shadow border-l-4 border-indigo-500 flex items-center justify-between">
              <div>
                  <div className="text-gray-500 text-sm">Bugünkü Satış</div>
                  <div className="text-2xl font-bold">{stats.todaySales.toFixed(2)} ₺</div>
              </div>
              <TrendingUp className="text-indigo-200" size={32} />
          </div>

          <div className="bg-white p-4 rounded shadow border-l-4 border-green-500 flex items-center justify-between">
              <div>
                  <div className="text-gray-500 text-sm">Toplam Gelir</div>
                  <div className="text-2xl font-bold">{stats.totalSales.toFixed(2)} ₺</div>
              </div>
              <Wallet className="text-green-200" size={32} />
          </div>

          <div className="bg-white p-4 rounded shadow border-l-4 border-red-500 flex items-center justify-between">
              <div>
                  <div className="text-gray-500 text-sm">Toplam Gider</div>
                  <div className="text-2xl font-bold">{stats.totalExpense.toFixed(2)} ₺</div>
              </div>
              <TrendingUp className="text-red-200" size={32} />
          </div>

          <div className="bg-white p-4 rounded shadow border-l-4 border-orange-500 flex items-center justify-between">
              <div>
                  <div className="text-gray-500 text-sm">Kritik Stok</div>
                  <div className="text-2xl font-bold">{stats.lowStockCount} Ürün</div>
              </div>
              <AlertTriangle className="text-orange-200" size={32} />
          </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Quick Actions */}
          <div className="bg-white p-6 rounded shadow">
              <h3 className="font-bold text-lg mb-4">Hızlı İşlemler</h3>
              <div className="grid grid-cols-2 gap-4">
                  <Link to="/pos" className="bg-indigo-50 p-4 rounded text-indigo-700 font-medium hover:bg-indigo-100 flex flex-col items-center">
                      <ShoppingCart className="mb-2"/>
                      Fiziksel Satış Yap
                  </Link>
                  <Link to="/orders" className="bg-green-50 p-4 rounded text-green-700 font-medium hover:bg-green-100 flex flex-col items-center">
                      <TrendingUp className="mb-2"/>
                      Pazaryeri Siparişi
                  </Link>
                  <Link to="/products" className="bg-blue-50 p-4 rounded text-blue-700 font-medium hover:bg-blue-100 flex flex-col items-center">
                      <ShoppingCart className="mb-2"/>
                      Ürün / XML Ekle
                  </Link>
                  <Link to="/finance" className="bg-orange-50 p-4 rounded text-orange-700 font-medium hover:bg-orange-100 flex flex-col items-center">
                      <Wallet className="mb-2"/>
                      Gider Ekle
                  </Link>
              </div>
          </div>

          {/* Top Products */}
          <div className="bg-white p-6 rounded shadow">
              <h3 className="font-bold text-lg mb-4">En Çok Satanlar</h3>
              <div className="space-y-3">
                  {topProducts.length === 0 && <p className="text-gray-400">Veri yok</p>}
                  {topProducts.map((p, i) => (
                      <div key={p.id} className="flex justify-between items-center border-b pb-2 last:border-0">
                          <div className="flex items-center">
                              <span className="font-bold text-gray-400 mr-3">#{i+1}</span>
                              <div>
                                  <div className="font-medium text-sm">{p.name}</div>
                                  <div className="text-xs text-gray-500">{p.sku}</div>
                              </div>
                          </div>
                          <div className="font-bold text-indigo-600">{p.sold} Adet</div>
                      </div>
                  ))}
              </div>
          </div>
      </div>
    </div>
  );
}
