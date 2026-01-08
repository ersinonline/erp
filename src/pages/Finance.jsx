import React, { useState, useEffect } from 'react';
import { db, storage } from '../firebase';
import { collection, addDoc, getDocs, query, orderBy, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useCompany } from '../contexts/CompanyContext';
import { TrendingUp, TrendingDown, Paperclip, Trash2 } from 'lucide-react';

export default function Finance() {
  const { companyId } = useCompany();
  const [transactions, setTransactions] = useState([]); // Mixed Income/Expense
  const [loading, setLoading] = useState(false);

  // Form
  const [type, setType] = useState('expense'); // expense | income
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState('');
  const [file, setFile] = useState(null);

  useEffect(() => {
    if (companyId) fetchData();
  }, [companyId]);

  const fetchData = async () => {
    setLoading(true);
    // Fetch expenses
    const expSnap = await getDocs(collection(db, `companies/${companyId}/expenses`));
    const expenses = expSnap.docs.map(d => ({ id: d.id, ...d.data(), type: 'expense' }));

    // Fetch incomes
    const incSnap = await getDocs(collection(db, `companies/${companyId}/incomes`));
    const incomes = incSnap.docs.map(d => ({ id: d.id, ...d.data(), type: 'income' }));

    const all = [...expenses, ...incomes].sort((a, b) => new Date(b.date) - new Date(a.date));
    setTransactions(all);
    setLoading(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!amount || !category) return;

    try {
        let fileUrl = "";
        if (file) {
            const path = `companies/${companyId}/attachments/${Date.now()}_${file.name}`;
            const storageRef = ref(storage, path);
            await uploadBytes(storageRef, file);
            fileUrl = await getDownloadURL(storageRef);
        }

        const colName = type === 'expense' ? 'expenses' : 'incomes';
        await addDoc(collection(db, `companies/${companyId}/${colName}`), {
            category,
            amount: Number(amount),
            date,
            note,
            attachments: fileUrl ? [fileUrl] : [],
            createdAt: serverTimestamp()
        });

        // Reset
        setAmount(''); setNote(''); setFile(null);
        fetchData();
    } catch (err) {
        console.error(err);
    }
  };

  const handleDelete = async (item) => {
      if(!window.confirm("Silmek istediğinize emin misiniz?")) return;
      try {
          const colName = item.type === 'expense' ? 'expenses' : 'incomes';
          await deleteDoc(doc(db, `companies/${companyId}/${colName}`, item.id));
          fetchData();
      } catch (err) {
          console.error(err);
      }
  };

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);

  return (
    <div className="space-y-6">
       <div className="grid grid-cols-3 gap-4">
           <div className="bg-white p-4 rounded shadow">
               <div className="text-gray-500 text-sm">Toplam Gelir</div>
               <div className="text-2xl font-bold text-green-600">+{totalIncome.toFixed(2)} ₺</div>
           </div>
           <div className="bg-white p-4 rounded shadow">
               <div className="text-gray-500 text-sm">Toplam Gider</div>
               <div className="text-2xl font-bold text-red-600">-{totalExpense.toFixed(2)} ₺</div>
           </div>
           <div className="bg-white p-4 rounded shadow">
               <div className="text-gray-500 text-sm">Net Durum</div>
               <div className={`text-2xl font-bold ${(totalIncome - totalExpense) >= 0 ? 'text-indigo-600' : 'text-red-600'}`}>
                   {(totalIncome - totalExpense).toFixed(2)} ₺
               </div>
           </div>
       </div>

       <div className="flex gap-6">
           {/* Form */}
           <div className="w-1/3 bg-white p-6 rounded shadow h-fit">
               <h2 className="font-bold text-lg mb-4">Yeni Kayıt</h2>
               <form onSubmit={handleSave} className="space-y-4">
                   <div className="flex bg-gray-100 rounded p-1">
                       <button type="button" onClick={() => setType('income')} className={`flex-1 py-1 rounded ${type === 'income' ? 'bg-white shadow text-green-700' : ''}`}>Gelir</button>
                       <button type="button" onClick={() => setType('expense')} className={`flex-1 py-1 rounded ${type === 'expense' ? 'bg-white shadow text-red-700' : ''}`}>Gider</button>
                   </div>

                   <div>
                       <label className="block text-sm text-gray-700">Tutar</label>
                       <input type="number" required value={amount} onChange={e => setAmount(e.target.value)} className="w-full border rounded p-2" />
                   </div>

                   <div>
                       <label className="block text-sm text-gray-700">Kategori</label>
                       {type === 'expense' ? (
                           <select value={category} onChange={e => setCategory(e.target.value)} className="w-full border rounded p-2">
                               <option value="">Seçiniz</option>
                               <option value="kira">Kira</option>
                               <option value="kargo">Kargo</option>
                               <option value="reklam">Reklam</option>
                               <option value="muhasebe">Muhasebe</option>
                               <option value="mal_alim">Mal Alımı</option>
                               <option value="diger">Diğer</option>
                           </select>
                       ) : (
                           <input placeholder="Örn: Danışmanlık" value={category} onChange={e => setCategory(e.target.value)} className="w-full border rounded p-2" />
                       )}
                   </div>

                   <div>
                       <label className="block text-sm text-gray-700">Tarih</label>
                       <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full border rounded p-2" />
                   </div>

                   <div>
                       <label className="block text-sm text-gray-700">Not / Açıklama</label>
                       <textarea value={note} onChange={e => setNote(e.target.value)} className="w-full border rounded p-2" rows={2}></textarea>
                   </div>

                   <div>
                       <label className="block text-sm text-gray-700">Dosya / Fiş (Opsiyonel)</label>
                       <input type="file" onChange={e => setFile(e.target.files[0])} className="w-full text-sm" />
                   </div>

                   <button type="submit" className={`w-full py-2 rounded text-white font-bold ${type === 'income' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>
                       Kaydet
                   </button>
               </form>
           </div>

           {/* List */}
           <div className="flex-1 bg-white rounded shadow overflow-hidden">
               <table className="min-w-full divide-y divide-gray-200">
                   <thead className="bg-gray-50">
                       <tr>
                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tarih</th>
                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tip</th>
                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Kategori</th>
                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tutar</th>
                           <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Belge</th>
                           <th className="px-6 py-3 text-right"></th>
                       </tr>
                   </thead>
                   <tbody className="bg-white divide-y divide-gray-200">
                       {transactions.map(t => (
                           <tr key={t.id}>
                               <td className="px-6 py-4 text-sm text-gray-500">{t.date}</td>
                               <td className="px-6 py-4">
                                   {t.type === 'income' ?
                                     <span className="flex items-center text-green-600"><TrendingUp size={16} className="mr-1"/> Gelir</span> :
                                     <span className="flex items-center text-red-600"><TrendingDown size={16} className="mr-1"/> Gider</span>
                                   }
                               </td>
                               <td className="px-6 py-4 text-sm capitalize">{t.category}</td>
                               <td className="px-6 py-4 font-bold">{t.amount} ₺</td>
                               <td className="px-6 py-4">
                                   {t.attachments && t.attachments.length > 0 && (
                                       <a href={t.attachments[0]} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline flex items-center">
                                           <Paperclip size={14} className="mr-1" /> Görüntüle
                                       </a>
                                   )}
                               </td>
                               <td className="px-6 py-4 text-right">
                                   <button onClick={() => handleDelete(t)} className="text-gray-400 hover:text-red-500"><Trash2 size={16} /></button>
                               </td>
                           </tr>
                       ))}
                   </tbody>
               </table>
           </div>
       </div>
    </div>
  );
}
