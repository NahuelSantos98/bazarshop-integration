import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bazar Zona Norte",
  description:
    "Bazar de demo — envíos desde Palermo hacia toda Zona Norte de Buenos Aires.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
