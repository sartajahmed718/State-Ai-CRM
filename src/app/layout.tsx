import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "STATE AI | Agency Operating System",
  description: "The Enterprise CRM for modern AI Agencies.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      style={{ backgroundColor: '#F5F7FA' }}
    >
      <body className="min-h-full flex flex-col bg-[#F5F7FA] text-[#0F172A] selection:bg-[#2563EB] selection:text-white">
        {children}
      </body>
    </html>
  );
}
