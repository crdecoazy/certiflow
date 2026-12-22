import './globals.css';
import { AuthProvider } from '../context/AuthContext';
import { NotificationProvider } from '../context/NotificationContext';
import Navbar from '../components/common/Navbar';
import GuidedTour from '../components/tour/GuidedTour';

export const metadata = {
  title: 'CertiFlow | Blockchain Academic Certification & Verification Portal',
  description: 'Tamper-proof blockchain credentialing, student lifecycle management, course mapping, grievance resolution, and instant QR certificate verification.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 min-h-screen flex flex-col antialiased">
        <AuthProvider>
          <NotificationProvider>
            <Navbar />
            <main className="flex-1">
              {children}
            </main>
            <GuidedTour />
          </NotificationProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
