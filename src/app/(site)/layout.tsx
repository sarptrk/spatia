import SiteHeader from "@/components/SiteHeader";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="wrap">
      <SiteHeader />
      <p className="proto-note">Class prototype. No real emails are sent and all data stays in this browser.</p>
      <main style={{ display: "flex", flexDirection: "column", gap: 20 }}>{children}</main>
      <footer className="footer">
        <span>SPATIA, VR focus groups for spatial design</span>
        <span>Prototype, November 2026</span>
      </footer>
    </div>
  );
}
