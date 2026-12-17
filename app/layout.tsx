import type { Metadata, Viewport } from 'next'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'
import TrackingProvider from '@/components/trackingsystem'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export const metadata: Metadata = {
  title: 'Felix Maloba | Data Analyst',
  description: 'Turning raw data into strategic clarity. Premium portfolio of an independent data strategist and analyst.',
  keywords: 'data strategist, data analyst, SQL, Python, Power BI, Tableau, analytics',
  generator: 'Next.js',
icons: {
  icon: [
    {
      url: 'https://res.cloudinary.com/die3d5pth/image/upload/w_32,h_32,c_fit/v1796619230/logo2_wbkqnp.png',
      sizes: '32x32',
      type: 'image/png',
       media: '(prefers-color-scheme: light)',
    },
    {
      url: 'https://res.cloudinary.com/die3d5pth/image/upload/w_192,h_192,c_fit/v1796619230/logo2_wbkqnp.png',
      sizes: '192x192',
      type: 'image/png',
      media: '(prefers-color-scheme: dark)',
    },
  ],
  apple: 'https://res.cloudinary.com/die3d5pth/image/upload/w_180,h_180,c_pad,b_black/v1796619230/logo2_wbkqnp.png',
},
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <head>
        <link rel="preload" href="https://api.fontshare.com/v2/css?f[]=satoshi@900,700,500,300,400&f[]=clash-display@200,400,700,500,600,300&display=swap" as="style" />
      </head>
      <body className="antialiased bg-black text-[#F2EFE9] selection:bg-[#D4AF37]/30 selection:text-[#F2EFE9]">
        <TrackingProvider />
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
