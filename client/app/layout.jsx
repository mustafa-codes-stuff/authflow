import './globals.css';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'AuthFlow | Scalable Authentication Demo',
  description: 'A scalable authentication system demonstrating login, MFA, session management, and LLM-based log analysis.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-black text-white min-h-screen selection:bg-white selection:text-black`}>
        {children}
      </body>
    </html>
  );
}
