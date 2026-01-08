import React, { useState } from 'react';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { useCompany } from '../contexts/CompanyContext';
import { useNavigate } from 'react-router-dom';

export default function CreateCompany() {
  const { currentUser } = useAuth();
  const { refreshCompany } = useCompany();
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await addDoc(collection(db, 'companies'), {
        name,
        ownerUid: currentUser.uid,
        createdAt: serverTimestamp(),
      });
      await refreshCompany();
      // Force reload or redirect to ensure context updates
      navigate('/');
    } catch (error) {
      console.error("Error creating company:", error);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded-lg shadow-md w-96">
        <h2 className="text-2xl font-bold mb-4 text-center">Firma Oluştur</h2>
        <p className="text-gray-600 mb-6 text-center text-sm">
          Sistemi kullanmaya başlamak için bir firma profili oluşturmalısınız.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="companyName" className="block text-sm font-medium text-gray-700">Firma Adı</label>
            <input
              id="companyName"
              type="text"
              required
              className="mt-1 block w-full border border-gray-300 rounded-md p-2"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Örn: Benim Mağazam A.Ş."
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-600 text-white py-2 rounded-md hover:bg-green-700 disabled:opacity-50"
          >
            {loading ? 'Oluşturuluyor...' : 'Firma Oluştur'}
          </button>
        </form>
      </div>
    </div>
  );
}
