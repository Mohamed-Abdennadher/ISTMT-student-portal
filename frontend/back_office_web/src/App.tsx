/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Dashboard from './pages/Dashboard';
import Inscriptions from './pages/Inscriptions';
import Notes from './pages/Notes';
import Annonces from './pages/Annonces';
import Reclamations from './pages/Reclamations';
import Absences from './pages/Absences';
import Catalogue from './pages/Catalogue';
import Bibliotheque from './pages/Bibliotheque';
import SignIn from './pages/SignIn';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/signin" state={{ from: location }} replace />;
  }

  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/signin" element={<SignIn />} />
        <Route path="/" element={<RequireAuth><Layout /></RequireAuth>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="inscriptions" element={<Inscriptions />} />
          <Route path="notes" element={<Notes />} />
          <Route path="annonces" element={<Annonces />} />
          <Route path="reclamations" element={<Reclamations />} />
          <Route path="absences" element={<Absences />} />
          <Route path="catalogue" element={<Catalogue />} />
          <Route path="bibliotheque" element={<Bibliotheque />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
