import "./style.css";
export const metadata = { title: "Nexora — Desk & network gear" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
