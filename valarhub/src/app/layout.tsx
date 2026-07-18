import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LangProvider } from "@/components/LangProvider";

export const metadata: Metadata = {
  title: "ValarHub — Box Turf, Tirunelveli",
  description:
    "Book cricket & football slots at ValarHub box turf, Tirunelveli. Live availability, instant online payment, easy cancellation.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "ValarHub", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0b1120",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <LangProvider>{children}</LangProvider>
      </body>
    </html>
  );
}
