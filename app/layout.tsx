import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = {
  title: "Shivam Mangal | Operations and supply chain, IMT Ghaziabad",
  description:
    "PGDM student with 41 months of experience managing an LPG distributorship serving 15,000+ customers.",
};

export const viewport: Viewport = { themeColor: "#0c1418" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={archivo.variable} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
