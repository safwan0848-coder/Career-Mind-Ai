function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-6 text-center text-sm text-slate-500 sm:px-6">
        <p>CareerMind AI - Phase 1 Project Foundation</p>
        <p className="mt-1">© {currentYear} CareerMind AI. All rights reserved.</p>
      </div>
    </footer>
  );
}

export default Footer;
