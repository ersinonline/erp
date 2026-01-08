import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, addDoc, getDocs, deleteDoc, doc, serverTimestamp, updateDoc, increment } from 'firebase/firestore';
import { useCompany } from '../contexts/CompanyContext';
import { Landmark, Trash2, Plus, ArrowUpRight, ArrowDownLeft } from 'lucide-react';

export default function BankAccounts() {
  const { companyId } = useCompany();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form State
  const [bankName, setBankName] = useState('');
  const [iban, setIban] = useState('');
  const [accountName, setAccountName] = useState('');
  const [openingBalance, setOpeningBalance] = useState(0);

  useEffect(() => {
    if (companyId) fetchAccounts();
  }, [companyId]);

  const fetchAccounts = async () => {
    setLoading(true);
    const snapshot = await getDocs(collection(db, `companies/${companyId}/bankAccounts`));
    setAccounts(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    setLoading(false);
  };

  const handleAddAccount = async (e) => {
    e.preventDefault();
    if (!companyId) return;
    try {
      await addDoc(collection(db, `companies/${companyId}/bankAccounts`), {
        bankName,
        iban,
        accountName,
        balance: Number(openingBalance), // Current balance starts as opening
        openingBalance: Number(openingBalance),
        createdAt: serverTimestamp()
      });
      setShowAddModal(false);
      setBankName(''); setIban(''); setAccountName(''); setOpeningBalance(0);
      fetchAccounts();
    } catch (error) {
      console.error("Error adding account", error);
    }
  };

  const handleDelete = async (id) => {
      if(!window.confirm("Bu hesabı silmek istediğinize emin misiniz?")) return;
      try {
          await deleteDoc(doc(db, `companies/${companyId}/bankAccounts`, id));
          fetchAccounts();
      } catch (err) {
          console.error(err);
      }
  };

  // Mock transaction visualization - In a real app we would query the subcollection 'transactions'
  // For this MVP, we just show the account cards and balances.

  return (
    <div className="space-y-6">
       <div className="flex justify-between items-center">
           <h1 className="text-2xl font-bold">Banka Hesapları</h1>
           <button onClick={() => setShowAddModal(true)} className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700">
               <Plus size={18} className="mr-2" /> Yeni Hesap Ekle
           </button>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
           {accounts.map(account => (
               <div key={account.id} className="bg-white rounded-lg shadow p-6 border-t-4 border-indigo-500 relative">
                   <div className="flex justify-between items-start mb-4">
                       <div className="flex items-center">
                           <div className="p-2 bg-indigo-50 rounded mr-3">
                               <Landmark className="text-indigo-600" size={24} />
                           </div>
                           <div>
                               <h3 className="font-bold text-gray-800">{account.bankName}</h3>
                               <p className="text-sm text-gray-500">{account.accountName}</p>
                           </div>
                       </div>
                       <button onClick={() => handleDelete(account.id)} className="text-gray-400 hover:text-red-500"><Trash2 size={16} /></button>
                   </div>

                   <div className="mb-4">
                       <p className="text-xs text-gray-400 uppercase font-semibold">IBAN</p>
                       <p className="font-mono text-gray-600 text-sm">{account.iban}</p>
                   </div>

                   <div className="flex justify-between items-end border-t pt-4">
                       <div>
                           <p className="text-xs text-gray-400 mb-1">Güncel Bakiye</p>
                           <p className="text-2xl font-bold text-gray-800">{account.balance?.toFixed(2)} ₺</p>
                       </div>
                       {/* Placeholder for future detailed view link */}
                       <button className="text-sm text-indigo-600 hover:underline">Hareketler</button>
                   </div>
               </div>
           ))}

           {accounts.length === 0 && (
               <div className="col-span-full text-center py-10 bg-gray-50 rounded border border-dashed border-gray-300">
                   <p className="text-gray-500">Henüz banka hesabı eklenmemiş.</p>
               </div>
           )}
       </div>

       {showAddModal && (
           <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
               <div className="bg-white rounded-lg w-full max-w-md p-6">
                   <h2 className="text-xl font-bold mb-4">Yeni Banka Hesabı</h2>
                   <form onSubmit={handleAddAccount} className="space-y-4">
                       <div>
                           <label className="block text-sm text-gray-700">Banka Adı</label>
                           <input required value={bankName} onChange={e => setBankName(e.target.value)} placeholder="Örn: Garanti BBVA" className="w-full border rounded p-2 mt-1" />
                       </div>
                       <div>
                           <label className="block text-sm text-gray-700">Hesap Adı / Rumuz</label>
                           <input required value={accountName} onChange={e => setAccountName(e.target.value)} placeholder="Örn: Şirket Ana Hesap" className="w-full border rounded p-2 mt-1" />
                       </div>
                       <div>
                           <label className="block text-sm text-gray-700">IBAN</label>
                           <input required value={iban} onChange={e => setIban(e.target.value)} placeholder="TR..." className="w-full border rounded p-2 mt-1" />
                       </div>
                       <div>
                           <label className="block text-sm text-gray-700">Açılış Bakiyesi</label>
                           <input type="number" value={openingBalance} onChange={e => setOpeningBalance(e.target.value)} className="w-full border rounded p-2 mt-1" />
                       </div>
                       <div className="flex justify-end space-x-2 pt-4">
                           <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 border rounded text-gray-700">İptal</button>
                           <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700">Kaydet</button>
                       </div>
                   </form>
               </div>
           </div>
       )}
    </div>
  );
}
