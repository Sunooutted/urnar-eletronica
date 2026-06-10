import React, { useState, useEffect } from 'react';
import { collection, query, onSnapshot, getDocs, Firestore } from 'firebase/firestore';
import { db as defaultDb } from '../lib/firebase';
import { Candidate, Role } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Users, Info, ShieldCheck, Clock } from 'lucide-react';
import { motion } from 'motion/react';

export default function ResultsDashboard({ db, theme }: { db: Firestore, theme: 'light' | 'dark' }) {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [votes, setVotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [roles, setRoles] = useState<Role[]>([]);
  const [resetting, setResetting] = useState(false);

  const isDark = theme === 'dark';

  useEffect(() => {
    // 1. Fetch Candidates and derive roles
    const fetchCandidates = async () => {
      const q = query(collection(db, 'candidates'));
      const snapshot = await getDocs(q);
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Candidate));
      setCandidates(list);
      
      const uniqueRoles = Array.from(new Set(list.map(c => c.role))).sort((a,b) => b.length - a.length) as Role[];
      setRoles(uniqueRoles);
    };
    fetchCandidates();

    // 2. Listen to Votes in real-time (Allowed by rules)
    const qV = query(collection(db, 'votes'));
    const unsubscribe = onSnapshot(qV, (snapshot) => {
      setVotes(snapshot.docs.map(doc => doc.data()));
      setLoading(false);
    });

    return () => unsubscribe();
  }, [db]);

  const resetSimulation = async () => {
    if (!confirm('Isso apagará todos os votos e reiniciará a simulação. Continuar?')) return;
    setResetting(true);
    try {
      // In a real app we'd use a cloud function. Here we'll delete client-side (Note: rules might block this if not admin)
      const qVotes = query(collection(db, 'votes'));
      const snapVotes = await getDocs(qVotes);
      
      const qVoters = query(collection(db, 'voters'));
      const snapVoters = await getDocs(qVoters);

      // This is a simulation hack - normally you'd use writeBatch
      const { deleteDoc, doc } = await import('firebase/firestore');
      
      const promises = [
        ...snapVotes.docs.map(d => deleteDoc(doc(db, 'votes', d.id))),
        ...snapVoters.docs.map(d => deleteDoc(doc(db, 'voters', d.id)))
      ];

      await Promise.all(promises);
      alert('Simulação reiniciada com sucesso!');
      window.location.reload();
    } catch (err: any) {
      console.error(err);
      alert('Erro ao resetar: ' + err.message);
    } finally {
      setResetting(false);
    }
  };

  const getResultsForRole = (role: Role) => {
    const roleVotes = votes.filter(v => v.role === role);
    const results = candidates
      .filter(c => c.role === role)
      .map(c => {
        const count = roleVotes.filter(v => v.candidateId === c.id).length;
        return {
          name: c.name,
          party: c.party,
          votos: count,
          perc: (roleVotes.length > 0 ? (count / roleVotes.length) * 100 : 0).toFixed(1)
        };
      })
      .sort((a, b) => b.votos - a.votos);

    // Add Brancos/Nulos
    const brancos = roleVotes.filter(v => v.candidateId === 'BRANCO').length;
    const nulos = roleVotes.filter(v => v.candidateId === 'NULO').length;

    return {
      data: results,
      total: roleVotes.length,
      brancos,
      nulos
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-[#141414]/10 dark:border-white/10 border-t-[#5A5A40] dark:border-t-white rounded-full animate-spin"></div>
          <p className="text-sm font-mono uppercase tracking-widest opacity-40 dark:opacity-60">Processando Auditoria...</p>
        </div>
      </div>
    );
  }

  if (votes.length === 0) {
    return (
      <div className="text-center py-20 bg-white dark:bg-neutral-900 rounded-[40px] border border-[#141414]/10 dark:border-white/10 transition-colors">
        <div className="w-16 h-16 bg-neutral-50 dark:bg-neutral-800 rounded-full flex items-center justify-center mx-auto mb-6">
           <BarChart3 size={32} className="text-neutral-300 dark:text-neutral-600" />
        </div>
        <h3 className="text-2xl font-bold mb-2">Aguardando Início da Votação</h3>
        <p className="text-neutral-400 dark:text-neutral-500 max-w-xs mx-auto">
          Nenhum voto foi registrado ainda. Os resultados aparecerão aqui assim que a primeira urna for confirmada.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {/* Overview Stats */}
      <div className="grid md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-neutral-900 p-6 rounded-2xl border border-[#141414]/10 dark:border-white/10 shadow-sm flex items-center gap-4 transition-colors">
          <div className="p-3 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
            <Users size={24} />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold tracking-widest opacity-40">Total de Eleitores</p>
            <p className="text-2xl font-black">{Array.from(new Set(votes.map(v => v.voterId))).length}</p>
          </div>
        </div>
        <div className="bg-white dark:bg-neutral-900 p-6 rounded-2xl border border-[#141414]/10 dark:border-white/10 shadow-sm flex items-center gap-4 transition-colors">
          <div className="p-3 bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 rounded-xl">
            <ShieldCheck size={24} />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold tracking-widest opacity-40">Votos Auditáveis</p>
            <p className="text-2xl font-black">{votes.length}</p>
          </div>
        </div>
        <div className="bg-white dark:bg-neutral-900 p-6 rounded-2xl border border-[#141414]/10 dark:border-white/10 shadow-sm flex items-center gap-4 transition-colors">
          <div className="p-3 bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-xl">
            <Clock size={24} />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold tracking-widest opacity-40">Última Atualização</p>
            <p className="text-sm font-mono font-bold uppercase">{new Date().toLocaleTimeString()}</p>
          </div>
        </div>
        <div className="bg-[#141414] dark:bg-neutral-800 p-6 rounded-2xl shadow-xl flex items-center justify-between text-white col-span-1 transition-colors">
           <div className="flex items-center gap-4">
              <div className="p-3 bg-white/10 rounded-xl">
                 <Info size={24} />
              </div>
              <p className="text-xs font-medium leading-tight">Atualização em tempo real.</p>
           </div>
           <button 
             onClick={resetSimulation}
             disabled={resetting}
             className="text-[10px] uppercase font-bold tracking-widest bg-red-500/20 hover:bg-red-500/40 px-3 py-2 rounded-lg transition-colors border border-red-500/30"
           >
             Reset
           </button>
        </div>
      </div>

      {roles.map(role => {
        const { data, total, brancos, nulos } = getResultsForRole(role);
        return (
          <div key={role} className="bg-white dark:bg-neutral-900 p-8 rounded-[32px] border border-[#141414]/10 dark:border-white/10 shadow-sm transition-colors">
            <div className="flex justify-between items-end mb-12">
              <div>
                <h3 className="text-4xl font-black tracking-tight uppercase mb-2">{role}</h3>
                <p className="text-xs uppercase font-mono tracking-widest opacity-40">Total apurado: {total} votos</p>
              </div>
              <div className="flex gap-4 text-xs font-bold uppercase tracking-widest">
                <span className="text-neutral-400 dark:text-neutral-500">Brancos: {brancos}</span>
                <span className="text-neutral-400 dark:text-neutral-500">Nulos: {nulos}</span>
              </div>
            </div>

            <div className="h-[400px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} layout="vertical" margin={{ left: 100 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(20,20,20,0.05)"} />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false}
                    tick={{ fontSize: 12, fontWeight: 700, fill: isDark ? '#FFFFFF' : '#141414' }}
                    width={150}
                  />
                  <Tooltip 
                    cursor={{ fill: isDark ? 'rgba(255,255,255,0.05)' : '#F5F5F0' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-[#141414] dark:bg-black text-white p-4 rounded-xl shadow-2xl border border-white/10">
                            <p className="text-xs uppercase opacity-50 mb-1">{payload[0].payload.party}</p>
                            <p className="font-bold text-lg mb-2">{payload[0].payload.name}</p>
                            <div className="flex justify-between items-end gap-12">
                               <div>
                                  <p className="text-[10px] uppercase opacity-50">Votos</p>
                                  <p className="text-xl font-black">{payload[0].value}</p>
                               </div>
                               <div className="text-right">
                                  <p className="text-[10px] uppercase opacity-50">Percentual</p>
                                  <p className="text-xl font-black text-[#5A5A40] dark:text-[#AFAFA0]">{payload[0].payload.perc}%</p>
                               </div>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="votos" radius={[0, 4, 4, 0]} barSize={40}>
                    {data.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === 0 ? (isDark ? '#AFAFA0' : '#5A5A40') : (isDark ? 'rgba(255,255,255,0.1)' : 'rgba(20,20,20,0.1)')} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-12 border-t border-[#141414]/5 dark:border-white/5 pt-8">
               {data.map((entry, i) => (
                 <div key={i} className="flex flex-col">
                    <span className="text-[10px] font-mono opacity-40 uppercase tracking-widest mb-1">{entry.party}</span>
                    <span className="font-black text-xl tracking-tight leading-none mb-2">{entry.perc}%</span>
                    <div className="w-full h-1 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                       <div className="h-full bg-[#141414] dark:bg-white" style={{ width: `${entry.perc}%` }}></div>
                    </div>
                 </div>
               ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
