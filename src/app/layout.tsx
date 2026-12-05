import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const heading = Fraunces({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-heading" });
const sans = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: { default: "Genix Catalog", template: "%s · Genix Catalog" },
  description: "Seu cartão de visitas virou um catálogo que vende.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#334539" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${heading.variable} ${sans.variable}`}>
      <body>
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
