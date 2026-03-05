import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MPS Dental Assistant",
  description: "DentaBot - Your dental care assistant",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
