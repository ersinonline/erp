import React, { useContext, useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, query, where, getDocs, doc, getDoc } from "firebase/firestore";
import { useAuth } from "./AuthContext";

const CompanyContext = React.createContext();

export function useCompany() {
  return useContext(CompanyContext);
}

export function CompanyProvider({ children }) {
  const { currentUser } = useAuth();
  const [companyId, setCompanyId] = useState(null);
  const [companyData, setCompanyData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchCompany() {
      if (!currentUser) {
        setCompanyId(null);
        setCompanyData(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        // Find company where current user is listed in users subcollection or is owner
        // Since firestore doesn't easily support querying subcollections across parents without collectionGroup (which needs index),
        // we might first check if the user has a custom claim or a profile doc.
        // For this architecture, let's assume we store a 'userProfile' in a top-level collection or
        // we query companies where 'ownerUid' == currentUser.uid for simplicity of this demo if they are the owner.
        // Or better: Use a top-level 'users' collection to map uid -> companyId.

        // Approach for this task: Check if user is owner of a company
        const q = query(collection(db, "companies"), where("ownerUid", "==", currentUser.uid));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
          const companyDoc = querySnapshot.docs[0];
          setCompanyId(companyDoc.id);
          setCompanyData(companyDoc.data());
        } else {
            // If not owner, maybe staff?
            // For MVP, we'll assume the creating user is the owner.
            // If we implement staff, we'd check a 'memberships' collection.
            setCompanyId(null);
        }

      } catch (error) {
        console.error("Error fetching company:", error);
      }
      setLoading(false);
    }

    fetchCompany();
  }, [currentUser]);

  const value = {
    companyId,
    companyData,
    loading,
    setCompanyId, // allow manual setting if needed after creation
    refreshCompany: async () => {
        // Manual refresh logic re-using the effect logic
         if (!currentUser) return;
         const q = query(collection(db, "companies"), where("ownerUid", "==", currentUser.uid));
         const querySnapshot = await getDocs(q);
         if (!querySnapshot.empty) {
           setCompanyId(querySnapshot.docs[0].id);
           setCompanyData(querySnapshot.docs[0].data());
         }
    }
  };

  return (
    <CompanyContext.Provider value={value}>
      {!loading && children}
    </CompanyContext.Provider>
  );
}
