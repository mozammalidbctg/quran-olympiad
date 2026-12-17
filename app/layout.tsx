import type { Metadata } from "next";
import "./globals.css";
import AppShell from "@/components/app-shell";
export const metadata: Metadata = { title:"Quran Learning Platform", description:"১১টি নির্বাচিত সূরা শেখা, বোঝা, মুখস্থ ও অনুশীলনের প্ল্যাটফর্ম।" };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="bn"><body><AppShell>{children}</AppShell></body></html>; }
