import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://kalipadang-smartresponse.vercel.app"),
  title: {
    default: "Kalipadang SmartResponse · Portal Pelayanan Warga",
    template: "%s · Kalipadang SmartResponse",
  },
  description:
    "Portal pelaporan warga Desa Kalipadang untuk mengirim laporan, melacak progres, dan melihat tindak lanjut desa secara transparan.",
  keywords: [
    "Kalipadang SmartResponse",
    "Desa Kalipadang",
    "laporan warga",
    "aspirasi digital",
    "pelayanan desa",
    "transparansi desa",
    "pengaduan masyarakat",
  ],
  authors: [{ name: "Kalipadang SmartResponse" }],
  creator: "Kalipadang SmartResponse",
  publisher: "Desa Kalipadang",
  applicationName: "Kalipadang SmartResponse",
  category: "public service",
  referrer: "origin-when-cross-origin",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: "Kalipadang SmartResponse",
    description:
      "Pelayanan warga Desa Kalipadang yang lebih tertib, responsif, dan mudah dipantau.",
    url: "https://kalipadang-smartresponse.vercel.app",
    siteName: "Kalipadang SmartResponse",
    locale: "id_ID",
    type: "website",
    images: [
      {
        url: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=85",
        width: 1200,
        height: 630,
        alt: "Kalipadang SmartResponse - Portal Pelayanan Warga",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kalipadang SmartResponse",
    description:
      "Portal aspirasi digital Desa Kalipadang untuk laporan warga, pelacakan tiket, dan feed transparansi.",
    images: [
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=85",
    ],
  },
  icons: {
    icon: [
      {
        url:
          "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='18' fill='%230F2A1D'/%3E%3Cpath d='M16 38c13-2 20-10 26-24 8 10 9 25 1 32-8 7-22 5-27-8Z' fill='%23AEC3B0'/%3E%3Cpath d='M21 39c8-4 15-10 22-23' fill='none' stroke='%23F8FAEE' stroke-width='3' stroke-linecap='round'/%3E%3C/svg%3E",
      },
    ],
    apple:
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='18' fill='%230F2A1D'/%3E%3Cpath d='M16 38c13-2 20-10 26-24 8 10 9 25 1 32-8 7-22 5-27-8Z' fill='%23AEC3B0'/%3E%3Cpath d='M21 39c8-4 15-10 22-23' fill='none' stroke='%23F8FAEE' stroke-width='3' stroke-linecap='round'/%3E%3C/svg%3E",
  },
};

export const viewport: Viewport = {
  themeColor: "#0F2A1D",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className="scroll-smooth">
      <body className="min-h-screen bg-[#F8FAEE] font-sans text-[#102418] antialiased selection:bg-[#375534]/20 selection:text-[#0F2A1D]">
        <a
          href="#main-content"
          className="fixed left-4 top-4 z-[999] -translate-y-24 rounded-full bg-[#0F2A1D] px-5 py-3 text-sm font-extrabold text-[#F8FAEE] shadow-2xl transition focus:translate-y-0"
        >
          Lewati ke konten utama
        </a>
        <div id="main-content" className="min-h-screen">
          {children}
        </div>
      </body>
    </html>
  );
}
