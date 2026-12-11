import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = { title: 'EcoClima UNISTMO — Panel administrativo', description: 'Monitoreo ambiental, ocupación y eficiencia energética con LoRaWAN' };

const themeScript = `try{var t=localStorage.getItem('eco-theme')||'dark';document.documentElement.classList.toggle('dark',t==='dark')}catch(e){document.documentElement.classList.add('dark')}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className="dark" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
