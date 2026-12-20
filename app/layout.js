import { Baloo_2, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const display = Baloo_2({ subsets: ["latin"], weight: ["600", "800"], variable: "--fd" });
const body = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--fb" });

export const metadata = { title: "Kantor Konten AI" };
export default function Layout({ children }) {
  return <html lang="id" className={`${display.variable} ${body.variable}`}><body>{children}</body></html>;
}
