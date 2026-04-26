import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SafeQB - SOC Analytics Platform",
  description: "Connected SQB Digital Bank Demo and SafeQB SOC analytics"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
