import React from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, signIn, logOut } from '../lib/firebase';
import { LogIn, LogOut, CheckCircle2, ShieldCheck, BarChart3, Sun, Moon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: 'vote' | 'results';
  setActiveTab: (tab: 'vote' | 'results') => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export default function Layout({ children, activeTab, setActiveTab, theme, toggleTheme }: LayoutProps) {
  const [user, loading] = useAuthState(auth);

  return (
    <div className="min-h-screen bg-[#F5F5F0] dark:bg-[#0A0A0A] text-[#141414] dark:text-white font-sans selection:bg-[#5A5A40] selection:text-white transition-colors duration-300">
      {/* Header */}
      <header className="border-b border-[#141414]/10 dark:border-white/10 bg-white/80 dark:bg-black/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#141414] dark:bg-white text-white dark:text-black flex items-center justify-center rounded-lg shadow-lg">
              <ShieldCheck size={24} />
            </div>
            <div>
              <h1 className="font-bold text-xl tracking-tight uppercase">Urna Digital</h1>
              <p className="text-[10px] uppercase font-mono opacity-50 tracking-[0.2em] -mt-1">
                Simulação Eleitoral Segura
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8">
            <button
              onClick={() => setActiveTab('vote')}
              className={`flex items-center gap-2 text-sm font-medium transition-all ${
                activeTab === 'vote' ? 'text-[#141414] dark:text-white' : 'text-[#141414]/40 dark:text-white/40 hover:text-[#141414] dark:hover:text-white'
              }`}
            >
              <CheckCircle2 size={18} className={activeTab === 'vote' ? 'text-[#5A5A40] dark:text-[#AFAFA0]' : ''} />
              Votação
            </button>
            <button
              onClick={() => setActiveTab('results')}
              className={`flex items-center gap-2 text-sm font-medium transition-all ${
                activeTab === 'results' ? 'text-[#141414] dark:text-white' : 'text-[#141414]/40 dark:text-white/40 hover:text-[#141414] dark:hover:text-white'
              }`}
            >
              <BarChart3 size={18} className={activeTab === 'results' ? 'text-[#5A5A40] dark:text-[#AFAFA0]' : ''} />
              Resultados
            </button>
          </nav>

          <div className="flex items-center gap-4">
            <button
              onClick={toggleTheme}
              className="p-2.5 bg-neutral-100 dark:bg-neutral-800 rounded-full transition-all hover:scale-110 active:scale-95"
              title={theme === 'light' ? 'Ativar Modo Escuro' : 'Ativar Modo Claro'}
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} className="text-yellow-400" />}
            </button>

            {user ? (
              <div className="flex items-center gap-4 bg-white dark:bg-neutral-900 border border-[#141414]/10 dark:border-white/10 rounded-full pl-2 pr-2 py-1 shadow-sm">
                <img src={user.photoURL || ''} alt="" className="w-8 h-8 rounded-full border border-[#141414]/5 dark:border-white/5" />
                <span className="text-xs font-medium pr-2 hidden sm:inline">{user.displayName}</span>
                <button
                  onClick={logOut}
                  className="flex items-center gap-2 px-3 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-full transition-colors group"
                  title="Sair"
                >
                  <span className="text-xs font-semibold hidden lg:inline text-neutral-400 group-hover:text-red-500">Sair</span>
                  <LogOut size={16} className="text-neutral-400 group-hover:text-red-500" />
                </button>
              </div>
            ) : (
              <button
                onClick={signIn}
                disabled={loading}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#141414] dark:bg-white text-white dark:text-black rounded-full text-sm font-semibold hover:opacity-90 transition-all disabled:opacity-50 shadow-md active:scale-95"
              >
                <LogIn size={18} />
                Entrar com Google
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#141414]/5 dark:border-white/5 py-12 mt-auto">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6 opacity-40 dark:opacity-60">
          <p className="text-xs font-mono">
            &copy; {new Date().getFullYear()} URNA DIGITAL SIMULATOR // TRANSPARÊNCIA E SEGURANÇA
          </p>
          <div className="flex items-center gap-8 text-[10px] uppercase font-bold tracking-widest text-[#141414] dark:text-white">
            <span>Blockchain Simulated</span>
            <span>Firebase Audited</span>
            <span>Open Source</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
