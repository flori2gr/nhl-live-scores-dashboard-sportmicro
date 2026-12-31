import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Hockey Live Feed | Sportmicro Dashboard',
  description: 'A developer-focused hockey live data dashboard powered by Sportmicro.'
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
