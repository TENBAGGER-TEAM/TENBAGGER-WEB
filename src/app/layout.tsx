import type { Metadata } from "next";
import { QueryProvider } from "@/providers/query-provider";
import { LaunchSplash } from "@/components/launch-splash";
import "./globals.css";

export const metadata: Metadata = {
  title: "TenBagger",
  description: "TenBagger web application",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body><LaunchSplash /><QueryProvider>{children}</QueryProvider></body>
    </html>
  );
}
