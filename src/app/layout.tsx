import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "cURLCraft — Convert cURL to Python, JS, Go & More",
  description: "Paste any cURL command and instantly convert it to Python, JavaScript, Go, PHP, Ruby, Rust, and more. Beautiful dark-mode UI, one-click copy, free to use.",
  keywords: ["curl converter", "curl to python", "curl to javascript", "api testing", "developer tools", "curl to code"],
  openGraph: {
    title: "cURLCraft — cURL to Code Converter",
    description: "Convert any cURL command to Python, JavaScript, Go, PHP, Ruby and more in seconds.",
    type: "website",
    siteName: "cURLCraft",
  },
  twitter: {
    card: "summary_large_image",
    title: "cURLCraft — cURL to Code Converter",
    description: "Convert any cURL command to Python, JavaScript, Go, PHP, Ruby and more in seconds.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>⚡</text></svg>" />
      </head>
      <body className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased bg-[#0a0a0f] text-white min-h-screen flex flex-col`}>
        {children}
      </body>
    </html>
  );
}
