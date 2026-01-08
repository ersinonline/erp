import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { useCompany } from '../contexts/CompanyContext';
import { FileText, Printer } from 'lucide-react';

export default function Invoices() {
  const { companyId } = useCompany();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (companyId) fetchInvoices();
  }, [companyId]);

  const fetchInvoices = async () => {
    setLoading(true);
    // In a real app, 'invoices' might be a separate collection or derived from 'sales'.
    // For this MVP, we treat every Sale as an invoiceable item.
    const snapshot = await getDocs(collection(db, `companies/${companyId}/sales`));
    const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    // Sort desc by date
    list.sort((a,b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
    setInvoices(list);
    setLoading(false);
  };

  const handlePrint = (invoice) => {
      // Mock print
      const content = `
        FATURA
        ----------------
        Tarih: ${invoice.createdAt?.toDate().toLocaleDateString()}
        Müşteri: ${invoice.customerName || 'Misafir'}
        Tutar: ${invoice.totals?.grandTotal} TL

        Kalemler:
        ${invoice.items.map(i => `- ${i.name} (${i.qty} x ${i.unitPrice || i.price})`).join('\n')}
      `;
      alert("Yazıcıya gönderiliyor:\n" + content);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Faturalar</h1>
      <div className="bg-white rounded shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tarih</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tip</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Müşteri / No</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tutar</th>
              <th className="px-6 py-3 text-right">İşlem</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? <tr><td colSpan="5" className="p-4 text-center">Yükleniyor...</td></tr> :
             invoices.map(inv => (
              <tr key={inv.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 text-sm text-gray-500">
                    {inv.createdAt?.toDate().toLocaleDateString()}
                </td>
                <td className="px-6 py-4">
                    <span className={`px-2 text-xs rounded-full ${inv.type === 'pos' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}`}>
                        {inv.type === 'pos' ? 'Fiziksel Satış' : `Pazaryeri (${inv.marketplace})`}
                    </span>
                </td>
                <td className="px-6 py-4 text-sm">
                    <div>{inv.customerName || 'Misafir Müşteri'}</div>
                    <div className="text-xs text-gray-400">{inv.orderNo || inv.id.substring(0,8)}</div>
                </td>
                <td className="px-6 py-4 font-bold">
                    {inv.totals?.grandTotal.toFixed(2)} ₺
                </td>
                <td className="px-6 py-4 text-right">
                    <button onClick={() => handlePrint(inv)} className="text-gray-600 hover:text-indigo-600">
                        <Printer size={18} />
                    </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
