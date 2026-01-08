import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, getDocs, addDoc, serverTimestamp, doc, updateDoc, increment } from 'firebase/firestore';
import { useCompany } from '../contexts/CompanyContext';
import { Search, ShoppingCart, Trash2, CreditCard, Banknote, Plus, Minus } from 'lucide-react';

export default function Pos() {
  const { companyId } = useCompany();
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (companyId) fetchProducts();
  }, [companyId]);

  const fetchProducts = async () => {
    setLoading(true);
    const snapshot = await getDocs(collection(db, `companies/${companyId}/products`));
    setProducts(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    setLoading(false);
  };

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.qty + delta);
        return { ...item, qty: newQty };
      }
      return item;
    }));
  };

  const removeFromCart = (id) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const calculateTotal = () => {
    return cart.reduce((acc, item) => acc + (item.salePrice * item.qty), 0);
  };

  const handleCheckout = async (paymentMethod) => {
    if (cart.length === 0) return;
    setProcessing(true);
    try {
      const totalAmount = calculateTotal();

      // 1. Create Sale Record
      const saleRef = await addDoc(collection(db, `companies/${companyId}/sales`), {
        type: 'pos',
        items: cart.map(item => ({
            productId: item.id,
            name: item.name,
            qty: item.qty,
            unitPrice: item.salePrice,
            taxRate: item.taxRate || 18
        })),
        totals: {
            subtotal: totalAmount / 1.18, // Simplified tax calc
            tax: totalAmount - (totalAmount / 1.18),
            grandTotal: totalAmount
        },
        paymentMethod,
        createdAt: serverTimestamp()
      });

      // 2. Update Stock
      // Note: Ideally use a Transaction or Batch, but for simplicity we do parallel updates
      await Promise.all(cart.map(item => {
          const productRef = doc(db, `companies/${companyId}/products`, item.id);
          return updateDoc(productRef, {
              stock: increment(-item.qty)
          });
      }));

      // 3. Optional: Create Transaction Record for Banks/Cash if we had that linked exactly

      setCart([]);
      alert("Satış Başarılı!");
      fetchProducts(); // Refresh stock display
    } catch (error) {
        console.error("Checkout error", error);
        alert("Satış sırasında hata oluştu.");
    }
    setProcessing(false);
  };

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.sku?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.barcode?.includes(searchTerm)
  );

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      {/* Product Grid (Left) */}
      <div className="flex-1 flex flex-col bg-white rounded shadow">
        <div className="p-4 border-b">
           <div className="flex items-center bg-gray-100 p-2 rounded">
             <Search className="text-gray-400 mr-2" />
             <input
                autoFocus
                type="text"
                placeholder="Ürün ara..."
                className="bg-transparent flex-1 outline-none"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
             />
           </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredProducts.map(product => (
                    <div
                        key={product.id}
                        onClick={() => addToCart(product)}
                        className="border rounded p-3 cursor-pointer hover:shadow-md transition-shadow flex flex-col items-center text-center bg-gray-50 hover:bg-white"
                    >
                        <div className="h-20 w-20 bg-gray-200 rounded mb-2 overflow-hidden">
                            {product.images && product.images[0] && <img src={product.images[0]} className="w-full h-full object-cover" />}
                        </div>
                        <h3 className="font-medium text-sm line-clamp-2">{product.name}</h3>
                        <p className="text-indigo-600 font-bold mt-1">{product.salePrice} ₺</p>
                        <p className={`text-xs mt-1 ${product.stock <= 5 ? 'text-red-500' : 'text-gray-500'}`}>Stok: {product.stock}</p>
                    </div>
                ))}
            </div>
        </div>
      </div>

      {/* Cart (Right) */}
      <div className="w-96 bg-white rounded shadow flex flex-col">
        <div className="p-4 border-b bg-gray-50 font-bold text-lg flex items-center">
            <ShoppingCart className="mr-2" /> Sepet
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {cart.length === 0 && <div className="text-gray-400 text-center mt-10">Sepet boş</div>}
            {cart.map(item => (
                <div key={item.id} className="flex justify-between items-center border-b pb-2">
                    <div className="flex-1">
                        <div className="font-medium text-sm">{item.name}</div>
                        <div className="text-xs text-gray-500">{item.salePrice} ₺ x {item.qty}</div>
                    </div>
                    <div className="flex items-center space-x-2">
                        <button onClick={() => updateQty(item.id, -1)} className="p-1 hover:bg-gray-200 rounded"><Minus size={14} /></button>
                        <span className="text-sm font-bold w-4 text-center">{item.qty}</span>
                        <button onClick={() => updateQty(item.id, 1)} className="p-1 hover:bg-gray-200 rounded"><Plus size={14} /></button>
                        <button onClick={() => removeFromCart(item.id)} className="text-red-500 p-1 hover:bg-red-50 rounded"><Trash2 size={16} /></button>
                    </div>
                </div>
            ))}
        </div>

        <div className="p-4 bg-gray-50 border-t">
            <div className="flex justify-between items-center mb-4">
                <span className="text-gray-600">Toplam</span>
                <span className="text-2xl font-bold text-indigo-600">{calculateTotal().toFixed(2)} ₺</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
                <button
                    disabled={processing || cart.length === 0}
                    onClick={() => handleCheckout('cash')}
                    className="flex flex-col items-center justify-center p-3 bg-green-100 text-green-700 rounded hover:bg-green-200 disabled:opacity-50"
                >
                    <Banknote className="mb-1" />
                    <span className="font-bold">Nakit</span>
                </button>
                <button
                    disabled={processing || cart.length === 0}
                    onClick={() => handleCheckout('card')}
                    className="flex flex-col items-center justify-center p-3 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 disabled:opacity-50"
                >
                    <CreditCard className="mb-1" />
                    <span className="font-bold">Kredi Kartı</span>
                </button>
            </div>
        </div>
      </div>
    </div>
  );
}
