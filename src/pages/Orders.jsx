import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, getDocs, doc, updateDoc, increment } from 'firebase/firestore';
import { useCompany } from '../contexts/CompanyContext';
import { ShoppingBag, Search, Plus, Trash2 } from 'lucide-react';

export default function Orders() {
  const { companyId } = useCompany();
  const [activeTab, setActiveTab] = useState('list'); // list | new
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  // New Order Form
  const [marketplace, setMarketplace] = useState('trendyol');
  const [orderNo, setOrderNo] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [orderItems, setOrderItems] = useState([]); // { productId, name, qty, price }
  const [productSearch, setProductSearch] = useState('');

  // Financials
  const [shippingCost, setShippingCost] = useState(0);
  const [commission, setCommission] = useState(0);
  const [discount, setDiscount] = useState(0);

  useEffect(() => {
    if (companyId) {
        fetchOrders();
        fetchProducts();
    }
  }, [companyId]);

  const fetchOrders = async () => {
      setLoading(true);
      // Ideally index by date desc
      const snapshot = await getDocs(collection(db, `companies/${companyId}/sales`));
      const list = snapshot.docs.map(d => ({id: d.id, ...d.data()}))
                                .filter(s => s.type === 'marketplace'); // Client side filter for demo
      setOrders(list);
      setLoading(false);
  };

  const fetchProducts = async () => {
      const snapshot = await getDocs(collection(db, `companies/${companyId}/products`));
      setProducts(snapshot.docs.map(d => ({id: d.id, ...d.data()})));
  };

  const addItem = (product) => {
      setOrderItems(prev => [...prev, {
          productId: product.id,
          name: product.name,
          qty: 1,
          price: product.salePrice,
          isAdHoc: false
      }]);
      setProductSearch('');
  };

  const addAdHocItem = () => {
      setOrderItems(prev => [...prev, {
          productId: null,
          name: productSearch,
          qty: 1,
          price: 0,
          isAdHoc: true
      }]);
      setProductSearch('');
  };

  const updateItem = (index, field, value) => {
      const newItems = [...orderItems];
      newItems[index][field] = value;
      setOrderItems(newItems);
  };

  const removeItem = (index) => {
      setOrderItems(prev => prev.filter((_, i) => i !== index));
  };

  // Order Details Modal
  const [selectedOrder, setSelectedOrder] = useState(null);

  const openOrderDetails = (order) => {
      setSelectedOrder(order);
  };

  const calculateTotal = () => {
      const subtotal = orderItems.reduce((acc, item) => acc + (item.price * item.qty), 0);
      return subtotal;
  };

  const calculateProfit = () => {
      const total = calculateTotal();
      // Simple profit logic: Total - Shipping - Commission - Discount
      // Cost of Goods Sold is harder without knowing which specific item batch,
      // but we could subtract (items * purchasePrice) if we looked it up.
      return total - shippingCost - commission - discount;
  };

  const handleSave = async (e) => {
      e.preventDefault();
      if (orderItems.length === 0) return;

      try {
          const subtotal = calculateTotal();
          const grandTotal = subtotal - discount; // Simplified logic, usually shipping/commission are expenses, not deductions from customer payment.
          // Let's assume grandTotal is what customer paid.

          await addDoc(collection(db, `companies/${companyId}/sales`), {
              type: 'marketplace',
              marketplace,
              orderNo,
              customerName,
              items: orderItems,
              totals: {
                  subtotal,
                  discount,
                  shipping: shippingCost,
                  commission,
                  grandTotal,
                  profitEstimate: calculateProfit()
              },
              createdAt: serverTimestamp()
          });

          // Stock update for catalog items
          await Promise.all(orderItems.filter(i => !i.isAdHoc && i.productId).map(item => {
              const ref = doc(db, `companies/${companyId}/products`, item.productId);
              return updateDoc(ref, { stock: increment(-item.qty) });
          }));

          setActiveTab('list');
          fetchOrders();
          // Reset form
          setOrderItems([]); setOrderNo(''); setCustomerName('');
          setShippingCost(0); setCommission(0); setDiscount(0);
      } catch (err) {
          console.error(err);
      }
  };

  const searchedProducts = productSearch ? products.filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase())) : [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
         <h1 className="text-2xl font-bold">Pazaryeri Siparişleri</h1>
         <div className="space-x-2">
             <button onClick={() => setActiveTab('list')} className={`px-4 py-2 rounded ${activeTab === 'list' ? 'bg-indigo-600 text-white' : 'bg-gray-100'}`}>Liste</button>
             <button onClick={() => setActiveTab('new')} className={`px-4 py-2 rounded ${activeTab === 'new' ? 'bg-indigo-600 text-white' : 'bg-gray-100'}`}>+ Yeni Sipariş</button>
         </div>
      </div>

      {activeTab === 'list' && (
          <div className="bg-white rounded shadow overflow-hidden">
             <table className="min-w-full divide-y divide-gray-200">
                 <thead className="bg-gray-50">
                     <tr>
                         <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Platform</th>
                         <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sipariş No</th>
                         <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tutar</th>
                         <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Müşteri</th>
                         <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Kâr (Tahmin)</th>
                     </tr>
                 </thead>
                 <tbody className="bg-white divide-y divide-gray-200">
                     {orders.map(order => (
                          <tr key={order.id} onClick={() => openOrderDetails(order)} className="hover:bg-gray-50 cursor-pointer">
                             <td className="px-6 py-4 capitalize">{order.marketplace}</td>
                             <td className="px-6 py-4">{order.orderNo}</td>
                             <td className="px-6 py-4 font-bold">{order.totals?.grandTotal} ₺</td>
                             <td className="px-6 py-4">{order.customerName}</td>
                             <td className="px-6 py-4 text-green-600">{order.totals?.profitEstimate} ₺</td>
                         </tr>
                     ))}
                 </tbody>
             </table>
          </div>
      )}

       {selectedOrder && (
           <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
               <div className="bg-white rounded-lg w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
                   <div className="flex justify-between items-center mb-4">
                       <h2 className="text-xl font-bold">Sipariş Detayı: {selectedOrder.orderNo}</h2>
                       <button onClick={() => setSelectedOrder(null)} className="text-gray-500 hover:text-black">X</button>
                   </div>
                   <div className="space-y-4">
                       <div className="grid grid-cols-2 gap-4 text-sm">
                           <div>
                               <span className="text-gray-500 block">Pazaryeri</span>
                               <span className="font-bold capitalize">{selectedOrder.marketplace}</span>
                           </div>
                           <div>
                               <span className="text-gray-500 block">Tarih</span>
                               <span className="font-bold">{selectedOrder.createdAt?.toDate?.().toLocaleDateString() || '-'}</span>
                           </div>
                           <div>
                               <span className="text-gray-500 block">Müşteri</span>
                               <span className="font-bold">{selectedOrder.customerName || '-'}</span>
                           </div>
                           <div>
                               <span className="text-gray-500 block">Kâr (Tahmin)</span>
                               <span className="font-bold text-green-600">{selectedOrder.totals?.profitEstimate} ₺</span>
                           </div>
                       </div>

                       <div className="border-t pt-4">
                           <h3 className="font-bold mb-2 text-sm">Ürünler</h3>
                           <table className="min-w-full text-sm">
                               <thead className="bg-gray-50">
                                   <tr>
                                       <th className="text-left p-2">Ürün</th>
                                       <th className="text-right p-2">Adet</th>
                                       <th className="text-right p-2">Fiyat</th>
                                       <th className="text-right p-2">Top.</th>
                                   </tr>
                               </thead>
                               <tbody>
                                   {selectedOrder.items.map((item, idx) => (
                                       <tr key={idx} className="border-b">
                                           <td className="p-2">{item.name}</td>
                                           <td className="p-2 text-right">{item.qty}</td>
                                           <td className="p-2 text-right">{item.price || item.unitPrice}</td>
                                           <td className="p-2 text-right">{((item.price || item.unitPrice) * item.qty).toFixed(2)}</td>
                                       </tr>
                                   ))}
                               </tbody>
                           </table>
                       </div>

                       <div className="border-t pt-4 bg-gray-50 p-2 rounded">
                           <div className="flex justify-between text-sm">
                               <span>Ara Toplam:</span>
                               <span>{selectedOrder.totals?.subtotal} ₺</span>
                           </div>
                           <div className="flex justify-between text-sm text-red-500">
                               <span>Komisyon:</span>
                               <span>-{selectedOrder.totals?.commission} ₺</span>
                           </div>
                           <div className="flex justify-between text-sm text-red-500">
                               <span>Kargo:</span>
                               <span>-{selectedOrder.totals?.shipping} ₺</span>
                           </div>
                           <div className="flex justify-between font-bold text-lg mt-2 pt-2 border-t border-gray-300">
                               <span>Genel Toplam:</span>
                               <span>{selectedOrder.totals?.grandTotal} ₺</span>
                           </div>
                       </div>
                   </div>
               </div>
           </div>
       )}

      {activeTab === 'new' && (
          <div className="bg-white p-6 rounded shadow max-w-4xl mx-auto">
             <form onSubmit={handleSave} className="space-y-6">
                 <div className="grid grid-cols-2 gap-4">
                     <div>
                         <label className="block text-sm font-medium text-gray-700">Pazaryeri</label>
                         <select value={marketplace} onChange={e => setMarketplace(e.target.value)} className="w-full border rounded p-2 mt-1">
                             <option value="trendyol">Trendyol</option>
                             <option value="hepsiburada">Hepsiburada</option>
                             <option value="n11">N11</option>
                             <option value="pazarama">Pazarama</option>
                             <option value="pttavm">PttAVM</option>
                             <option value="idefix">İdefix</option>
                         </select>
                     </div>
                     <div>
                         <label className="block text-sm font-medium text-gray-700">Sipariş Numarası</label>
                         <input required value={orderNo} onChange={e => setOrderNo(e.target.value)} className="w-full border rounded p-2 mt-1" />
                     </div>
                     <div className="col-span-2">
                         <label className="block text-sm font-medium text-gray-700">Müşteri Adı (Opsiyonel)</label>
                         <input value={customerName} onChange={e => setCustomerName(e.target.value)} className="w-full border rounded p-2 mt-1" />
                     </div>
                 </div>

                 <div className="border-t pt-4">
                     <h3 className="font-bold mb-2">Ürün Kalemleri</h3>
                     <div className="relative mb-4">
                         <input
                            placeholder="Katalogdan ürün ara veya manuel yaz..."
                            className="w-full border p-2 rounded"
                            value={productSearch}
                            onChange={e => setProductSearch(e.target.value)}
                         />
                         {productSearch && searchedProducts.length > 0 && (
                             <div className="absolute z-10 w-full bg-white border shadow max-h-40 overflow-auto">
                                 {searchedProducts.map(p => (
                                     <div key={p.id} onClick={() => addItem(p)} className="p-2 hover:bg-gray-100 cursor-pointer border-b">
                                         {p.name} ({p.sku}) - {p.salePrice} ₺
                                     </div>
                                 ))}
                             </div>
                         )}
                         {productSearch && searchedProducts.length === 0 && (
                             <button type="button" onClick={addAdHocItem} className="mt-1 text-sm text-indigo-600 font-medium">
                                 "{productSearch}" olarak ekle (Katalog dışı)
                             </button>
                         )}
                     </div>

                     <div className="space-y-2">
                         {orderItems.map((item, idx) => (
                             <div key={idx} className="flex items-center gap-2 bg-gray-50 p-2 rounded">
                                 <input
                                    className="flex-1 bg-transparent border-none outline-none font-medium"
                                    value={item.name}
                                    readOnly={!item.isAdHoc}
                                    onChange={e => updateItem(idx, 'name', e.target.value)}
                                 />
                                 <input
                                    type="number" className="w-20 border rounded p-1" placeholder="Adet"
                                    value={item.qty}
                                    onChange={e => updateItem(idx, 'qty', Number(e.target.value))}
                                 />
                                 <input
                                    type="number" className="w-24 border rounded p-1" placeholder="Fiyat"
                                    value={item.price}
                                    onChange={e => updateItem(idx, 'price', Number(e.target.value))}
                                 />
                                 <div className="w-20 font-bold text-right">{(item.qty * item.price).toFixed(2)}</div>
                                 <button type="button" onClick={() => removeItem(idx)} className="text-red-500"><Trash2 size={16} /></button>
                             </div>
                         ))}
                     </div>
                     <div className="text-right font-bold mt-2 text-lg">Ara Toplam: {calculateTotal().toFixed(2)} ₺</div>
                 </div>

                 <div className="border-t pt-4 grid grid-cols-3 gap-4">
                     <div>
                         <label className="block text-sm">Kargo Gideri</label>
                         <input type="number" value={shippingCost} onChange={e => setShippingCost(Number(e.target.value))} className="w-full border rounded p-2" />
                     </div>
                     <div>
                         <label className="block text-sm">Pazaryeri Komisyonu</label>
                         <input type="number" value={commission} onChange={e => setCommission(Number(e.target.value))} className="w-full border rounded p-2" />
                     </div>
                     <div>
                         <label className="block text-sm">Sipariş İndirimi</label>
                         <input type="number" value={discount} onChange={e => setDiscount(Number(e.target.value))} className="w-full border rounded p-2" />
                     </div>
                 </div>

                 <div className="bg-indigo-50 p-4 rounded flex justify-between items-center">
                     <div>
                         <div className="text-sm text-gray-600">Tahmini Kâr</div>
                         <div className="text-xl font-bold text-green-700">{calculateProfit().toFixed(2)} ₺</div>
                     </div>
                     <button type="submit" className="bg-indigo-600 text-white px-6 py-3 rounded hover:bg-indigo-700 font-bold">
                         Siparişi Kaydet
                     </button>
                 </div>
             </form>
          </div>
      )}
    </div>
  );
}
