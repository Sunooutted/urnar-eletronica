/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import Urna from './components/Urna';
import ResultsDashboard from './components/ResultsDashboard';
import { collection, getDocs, addDoc, getFirestore } from 'firebase/firestore';
import { db } from './lib/firebase';
import { Candidate } from './types';
import { Info, Database } from 'lucide-react';

const INITIAL_CANDIDATES: Omit<Candidate, 'id'>[] = [
  { name: 'Ana Silva', number: '10', party: 'PDS', role: 'Presidente', photoUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=400&fit=crop' },
  { name: 'Bruno Costa', number: '20', party: 'PLB', role: 'Presidente', photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop' },
  { name: 'Carla Souza', number: '30', party: 'PCD', role: 'Governador', photoUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&h=400&fit=crop' },
  { name: 'Daniel Oliveira', number: '40', party: 'PVT', role: 'Governador', photoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'vote' | 'results'>('vote');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('theme') as 'light' | 'dark') || 'light';
    }
    return 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

  const [seeding, setSeeding] = useState(false);
  const [hasCandidates, setHasCandidates] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [useDefaultDb, setUseDefaultDb] = useState(false);

  useEffect(() => {
    const checkCandidates = async () => {
      console.log('Starting checkCandidates...', useDefaultDb ? 'Default DB' : 'Config DB');
      const timeoutId = setTimeout(() => {
        if (initialLoading) {
          console.error('Initial check timed out after 15s');
          setError('Tempo de conexão esgotado. Verifique se o banco de dados está provisionado.');
          setInitialLoading(false);
        }
      }, 15000);

      try {
        const currentDb = useDefaultDb ? getFirestore(db.app) : db;
        console.log('Firebase DB instance:', currentDb);
        const q = collection(currentDb, 'candidates');
        console.log('Query created, fetching docs...');
        const snapshot = await getDocs(q);
        console.log('GetDocs completed. Empty:', snapshot.empty);
        if (!snapshot.empty) {
          setHasCandidates(true);
        }
      } catch (err: any) {
        console.error('CRITICAL: Error checking candidates:', err);
        setError(`Erro de conexão: ${err.code || err.message}`);
      } finally {
        clearTimeout(timeoutId);
        setInitialLoading(false);
      }
    };
    checkCandidates();
  }, [useDefaultDb]);

  const activeDb = useDefaultDb ? getFirestore(db.app) : db;

  const seedCandidates = async () => {
    setSeeding(true);
    setError(null);
    try {
      for (const cand of INITIAL_CANDIDATES) {
        await addDoc(collection(activeDb, 'candidates'), cand);
      }
      setHasCandidates(true);
    } catch (err: any) {
      console.error('Error seeding candidates:', err);
      setError(`Erro ao popular banco de dados: ${err.message}`);
    } finally {
      setSeeding(false);
    }
  };

  if (initialLoading) {
    return (
      <Layout activeTab={activeTab} setActiveTab={setActiveTab} theme={theme} toggleTheme={toggleTheme}>
        <div className="flex flex-col items-center justify-center p-12 h-64">
          <div className="w-10 h-10 border-4 border-[#141414]/10 dark:border-white/10 border-t-[#5A5A40] dark:border-t-white rounded-full animate-spin mb-4"></div>
          <p className="text-xs font-mono uppercase tracking-widest opacity-40 dark:opacity-60">Verificando integridade do sistema...</p>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout activeTab={activeTab} setActiveTab={setActiveTab} theme={theme} toggleTheme={toggleTheme}>
        <div className="max-w-xl mx-auto bg-white dark:bg-neutral-900 p-12 rounded-[32px] border border-red-500/20 shadow-sm text-center">
          <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-6 text-red-500">
            <Info size={32} />
          </div>
          <h2 className="text-2xl font-bold mb-4 text-red-900 dark:text-red-400">Erro de Inicialização</h2>
          <p className="text-neutral-500 dark:text-neutral-400 mb-8 leading-relaxed">
            Ocorreu um problema ao tentar iniciar o sistema de votação. Certifique-se de que o Firebase está configurado corretamente.
            <br />
            <code className="text-[10px] bg-neutral-100 dark:bg-neutral-800 p-4 rounded mt-4 block text-left overflow-auto max-h-40 font-mono text-neutral-800 dark:text-neutral-200">
              {JSON.stringify({
                message: error,
                projectId: activeDb?.app?.options?.projectId,
                databaseId: activeDb?._databaseId?.database || (activeDb as any).databaseId || 'default'
              }, null, 2)}
            </code>
          </p>
          <div className="flex flex-col gap-3">
            <button
              onClick={() => window.location.reload()}
              className="w-full bg-[#141414] dark:bg-white text-white dark:text-black py-4 rounded-2xl font-bold hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-all"
            >
              Tentar Novamente
            </button>
            {!useDefaultDb && (
              <button
                onClick={() => {
                  setUseDefaultDb(true);
                  setError(null);
                  setInitialLoading(true);
                }}
                className="w-full bg-white dark:bg-neutral-900 border border-[#141414]/10 dark:border-white/10 text-[#141414] dark:text-white py-4 rounded-2xl font-bold hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-all text-xs"
              >
                Usar Banco de Dados Padrão (Fix para Permissões)
              </button>
            )}
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab} theme={theme} toggleTheme={toggleTheme}>
      {!hasCandidates ? (
        <div className="max-w-xl mx-auto bg-white dark:bg-neutral-900 p-12 rounded-[32px] border border-[#141414]/10 dark:border-white/10 shadow-sm text-center">
          <div className="w-16 h-16 bg-neutral-100 rounded-2xl flex items-center justify-center mx-auto mb-6 text-[#141414]">
            <Database size={32} />
          </div>
          <h2 className="text-2xl font-bold mb-4 dark:text-white">Banco de Dados Vazio</h2>
          <p className="text-neutral-500 dark:text-neutral-400 mb-8 leading-relaxed">
            Para iniciar a simulação, é necessário cadastrar os candidatos no sistema. Como este é um ambiente de testes, você pode popular com dados iniciais.
          </p>
          <button
            onClick={seedCandidates}
            disabled={seeding}
            className="w-full bg-[#141414] dark:bg-white text-white dark:text-black py-4 rounded-2xl font-bold hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-all disabled:opacity-50 flex items-center justify-center gap-3"
          >
            {seeding ? (
              <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
            ) : (
              <Database size={20} />
            )}
            Popular Candidatos e Iniciar
          </button>
        </div>
      ) : activeTab === 'vote' ? (
        <Urna db={activeDb} theme={theme} />
      ) : (
        <ResultsDashboard db={activeDb} theme={theme} />
      )}
    </Layout>
  );
}
