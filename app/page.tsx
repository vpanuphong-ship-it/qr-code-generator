import QRGenerator from "./components/QRGenerator";

export default function Home() {
  return (
    <main className="min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        <header className="text-center mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/60 border border-white/70 backdrop-blur text-xs font-semibold text-slate-600 mb-4">
            <span className="w-2 h-2 rounded-full bg-gradient-to-r from-pink-500 to-violet-500 animate-pulse" />
            QR Studio
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight rainbow-text">
            Colorful QR Generator
          </h1>
          <p className="mt-3 text-slate-600 text-sm sm:text-base max-w-2xl mx-auto">
            สร้าง QR Code สวยๆ ได้ในไม่กี่วินาที — รองรับ URL, ข้อความ, WiFi, และ vCard
            พร้อมกำหนดสี ใส่กรอบข้อความ และดาวน์โหลดเป็น PNG หรือ SVG
          </p>
        </header>

        <QRGenerator />

        <footer className="text-center mt-10 sm:mt-14 text-xs text-slate-500">
          Made with <span className="text-pink-500">♥</span> — Next.js · qrcode.js · Tailwind
        </footer>
      </div>
    </main>
  );
}
