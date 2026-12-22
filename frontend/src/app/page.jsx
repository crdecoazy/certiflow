import React, { Suspense } from 'react';
import DualPlateAuth from '../components/auth/DualPlateAuth';

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center text-white text-xs">Loading CertiFlow...</div>}>
      <DualPlateAuth />
    </Suspense>
  );
}
