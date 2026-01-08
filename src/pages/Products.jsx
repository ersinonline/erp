import React, { useState, useEffect } from 'react';
import { db, storage } from '../firebase';
import { collection, addDoc, getDocs, updateDoc, doc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useCompany } from '../contexts/CompanyContext';
import { parseXML } from '../utils/xmlParser';
import { Search, Plus, Upload, Trash2, Edit, Save, X } from 'lucide-react';

export default function Products() {
  const { companyId } = useCompany();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Form State
  const [formData, setFormData] = useState({
    id: null, // For edit
    name: '', sku: '', barcode: '', brand: '',
    stock: 0, salePrice: 0, purchasePrice: 0, taxRate: 18,
    category: '', description: ''
  });
  const [imageFile, setImageFile] = useState(null);

  useEffect(() => {
    if (companyId) fetchProducts();
  }, [companyId]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const colRef = collection(db, `companies/${companyId}/products`);
      const snapshot = await getDocs(colRef);
      const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setProducts(list);
    } catch (error) {
      console.error("Error fetching products", error);
    }
    setLoading(false);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!companyId) return;
    setLoading(true);

    try {
      let imageUrl = "";
      if (imageFile) {
        const storageRef = ref(storage, `companies/${companyId}/products/${Date.now()}_${imageFile.name}`);
        await uploadBytes(storageRef, imageFile);
        imageUrl = await getDownloadURL(storageRef);
      }

      const productData = {
        name: formData.name,
        sku: formData.sku,
        barcode: formData.barcode,
        brand: formData.brand,
        stock: Number(formData.stock),
        salePrice: Number(formData.salePrice),
        purchasePrice: Number(formData.purchasePrice),
        taxRate: Number(formData.taxRate),
        updatedAt: serverTimestamp()
      };

      if (imageUrl) {
          productData.images = [imageUrl];
      }

      if (formData.id) {
          // Update existing
           await updateDoc(doc(db, `companies/${companyId}/products`, formData.id), productData);
      } else {
          // Create new
          await addDoc(collection(db, `companies/${companyId}/products`), productData);
      }

      setShowAddModal(false);
      setFormData({ id: null, name: '', sku: '', barcode: '', brand: '', stock: 0, salePrice: 0, purchasePrice: 0, taxRate: 18, category: '', description: '' });
      setImageFile(null);
      fetchProducts();
    } catch (error) {
      console.error("Error saving product", error);
    }
    setLoading(false);
  };

  const handleEdit = (product) => {
      setFormData({
          id: product.id,
          name: product.name || '',
          sku: product.sku || '',
          barcode: product.barcode || '',
          brand: product.brand || '',
          stock: product.stock || 0,
          salePrice: product.salePrice || 0,
          purchasePrice: product.purchasePrice || 0,
          taxRate: product.taxRate || 18,
          category: product.category || '',
          description: product.description || ''
      });
      setShowAddModal(true);
  };

  // XML Import Logic (Client-side simulation)
  const [xmlSource, setXmlSource] = useState("yenitoptanci");
  const [xmlContent, setXmlContent] = useState("");
  const [importStatus, setImportStatus] = useState("");

  const handleImport = async () => {
      if (!xmlContent) return;
      setImportStatus("Parsing...");
      try {
          const parsedProducts = parseXML(xmlContent, xmlSource);
          setImportStatus(`Found ${parsedProducts.length} items. Saving to database...`);

          // Batching is recommended for large sets, but standard Firestore has 500 limit per batch.
          // For this demo, we'll do sequential adds or Promise.all in chunks.
          // Warning: Massive reads/writes.

          const batchSize = 20;
          for (let i = 0; i < parsedProducts.length; i += batchSize) {
              const chunk = parsedProducts.slice(i, i + batchSize);
              await Promise.all(chunk.map(p => {
                  return addDoc(collection(db, `companies/${companyId}/products`), {
                      ...p,
                      updatedAt: serverTimestamp()
                  });
              }));
              setImportStatus(`Saved ${Math.min(i + batchSize, parsedProducts.length)} / ${parsedProducts.length}...`);
          }

          setImportStatus("Import Complete!");
          setTimeout(() => {
              setShowImportModal(false);
              setImportStatus("");
              setXmlContent("");
              fetchProducts();
          }, 1500);

      } catch (err) {
          console.error(err);
          setImportStatus("Error during import.");
      }
  };

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.sku?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.barcode?.includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Ürün Yönetimi</h1>
        <div className="flex space-x-2">
            <button
                onClick={() => setShowImportModal(true)}
                className="flex items-center px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
            >
                <Upload size={18} className="mr-2" /> XML Import
            </button>
            <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
            >
                <Plus size={18} className="mr-2" /> Yeni Ürün
            </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded shadow flex items-center">
         <Search className="text-gray-400 mr-2" />
         <input
            type="text"
            placeholder="Ürün adı, SKU veya Barkod ile ara..."
            className="flex-1 outline-none text-gray-700"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
         />
      </div>

      <div className="bg-white rounded shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ürün Adı</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">SKU / Barkod</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stok</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fiyat</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Kaynak</th>
              <th className="px-6 py-3 text-right"></th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
             {loading ? <tr><td colSpan="6" className="p-4 text-center">Yükleniyor...</td></tr> :
              filteredProducts.map(product => (
                 <tr key={product.id} className="hover:bg-gray-50 group">
                    <td className="px-6 py-4">
                        <div className="flex items-center">
                            {product.images && product.images[0] ?
                                <img src={product.images[0]} alt="" className="h-10 w-10 rounded object-cover mr-3" />
                                : <div className="h-10 w-10 rounded bg-gray-200 mr-3"></div>
                            }
                            <div>
                                <div className="text-sm font-medium text-gray-900">{product.name}</div>
                                <div className="text-xs text-gray-500">{product.brand}</div>
                            </div>
                        </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                        <div>{product.sku}</div>
                        <div className="text-xs">{product.barcode}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${product.stock < 5 ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                           {product.stock}
                        </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{product.salePrice} {product.currency || 'TL'}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{product.source || 'Manuel'}</td>
                    <td className="px-6 py-4 text-right">
                        <button onClick={() => handleEdit(product)} className="text-indigo-600 hover:text-indigo-900 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Edit size={18} />
                        </button>
                    </td>
                 </tr>
              ))
             }
             {!loading && filteredProducts.length === 0 && (
                 <tr><td colSpan="5" className="p-4 text-center text-gray-500">Ürün bulunamadı.</td></tr>
             )}
          </tbody>
        </table>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold">Yeni Ürün Ekle</h2>
                    <button onClick={() => setShowAddModal(false)}><X size={24} /></button>
                </div>
                <form onSubmit={handleSaveProduct} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Ürün Adı</label>
                            <input required name="name" value={formData.name} onChange={handleInputChange} className="mt-1 w-full border rounded p-2" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Marka</label>
                            <input name="brand" value={formData.brand} onChange={handleInputChange} className="mt-1 w-full border rounded p-2" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">SKU / Stok Kodu</label>
                            <input required name="sku" value={formData.sku} onChange={handleInputChange} className="mt-1 w-full border rounded p-2" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Barkod (EAN/GTIN)</label>
                            <input name="barcode" value={formData.barcode} onChange={handleInputChange} className="mt-1 w-full border rounded p-2" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Stok Adedi</label>
                            <input type="number" name="stock" value={formData.stock} onChange={handleInputChange} className="mt-1 w-full border rounded p-2" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">KDV Oranı (%)</label>
                            <input type="number" name="taxRate" value={formData.taxRate} onChange={handleInputChange} className="mt-1 w-full border rounded p-2" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Alış Fiyatı</label>
                            <input type="number" name="purchasePrice" value={formData.purchasePrice} onChange={handleInputChange} className="mt-1 w-full border rounded p-2" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Satış Fiyatı</label>
                            <input type="number" required name="salePrice" value={formData.salePrice} onChange={handleInputChange} className="mt-1 w-full border rounded p-2" />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Görsel Yükle</label>
                        <input type="file" onChange={(e) => setImageFile(e.target.files[0])} className="mt-1 w-full" />
                    </div>
                    <div className="flex justify-end space-x-2 pt-4">
                        <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 border rounded text-gray-700">İptal</button>
                        <button type="submit" disabled={loading} className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700">Kaydet</button>
                    </div>
                </form>
            </div>
        </div>
      )}

      {/* Import Modal */}
      {showImportModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg w-full max-w-lg p-6">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold">XML Ürün İçe Aktar</h2>
                    <button onClick={() => setShowImportModal(false)}><X size={24} /></button>
                </div>
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Kaynak Formatı</label>
                        <select value={xmlSource} onChange={e => setXmlSource(e.target.value)} className="mt-1 w-full border rounded p-2">
                            <option value="yenitoptanci">Yeni Toptancı</option>
                            <option value="colezium">Colezium</option>
                            <option value="hepsicdn">Hepsiburada / Hepsicdn</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">XML İçeriği (Copy-Paste)</label>
                        <textarea
                            rows={10}
                            className="mt-1 w-full border rounded p-2 text-xs font-mono"
                            placeholder="<Product>...</Product>..."
                            value={xmlContent}
                            onChange={e => setXmlContent(e.target.value)}
                        ></textarea>
                        <p className="text-xs text-gray-500 mt-1">Not: Gerçek senaryoda bu işlem Cloud Function üzerinden URL ile yapılır. Demo için içeriği buraya yapıştırın.</p>
                    </div>
                    {importStatus && <div className="text-sm font-medium text-indigo-600">{importStatus}</div>}
                    <div className="flex justify-end space-x-2 pt-4">
                         <button onClick={handleImport} disabled={!xmlContent || loading} className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">
                             İçe Aktar
                         </button>
                    </div>
                </div>
            </div>
          </div>
      )}
    </div>
  );
}
