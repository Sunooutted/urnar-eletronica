import React, { useState, useEffect, useRef } from 'react';
import { collection, query, where, getDocs, addDoc, serverTimestamp, setDoc, doc, updateDoc, arrayUnion, getDoc, Firestore } from 'firebase/firestore';
import { auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { Candidate, Role } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { User, ShieldAlert, CheckCircle, Volume2, Info } from 'lucide-react';

export default function Urna({ db, theme }: { db: Firestore, theme: 'light' | 'dark' }) {
  const [roles, setRoles] = useState<string[]>([]);
  const [currentRoleIndex, setCurrentRoleIndex] = useState(0);
  const [input, setInput] = useState<string>('');
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [currentCandidate, setCurrentCandidate] = useState<Candidate | null>(null);
  const [voted, setVoted] = useState<boolean>(false);
  const [votedRoles, setVotedRoles] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  // Sound ref
  const audioEnd = useRef<HTMLAudioElement | null>(null);
  const audioBeep = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    audioEnd.current = new Audio('https://www.myinstants.com/media/sounds/barulho-urna-eletronica-fim.mp3');
    audioBeep.current = new Audio('https://www.myinstants.com/media/sounds/tecla-da-urna-eletronica.mp3');
  }, []);

  // Load candidates and determine roles
  useEffect(() => {
    const fetchCandidates = async () => {
      try {
        const q = query(collection(db, 'candidates'));
        const snapshot = await getDocs(q);
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Candidate));
        setCandidates(list);
        
        // Extract unique roles and sort them (e.g., Governador before Presidente)
        const uniqueRoles = Array.from(new Set(list.map(c => c.role))).sort((a, b) => b.length - a.length);
        setRoles(uniqueRoles);
      } catch (err) {
        console.error(err);
      }
    };
    fetchCandidates();
  }, []);

  const step = roles[currentRoleIndex] as Role;

  // Fetch user voting status
  useEffect(() => {
    const checkUserStatus = async () => {
      if (!auth.currentUser || roles.length === 0) return;
      try {
        const docRef = doc(db, 'voters', auth.currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const finishedRoles = docSnap.data().votedRoles as string[];
          setVotedRoles(finishedRoles);
          
          // Find the first role the user hasn't voted for yet
          const nextIndex = roles.findIndex(r => !finishedRoles.includes(r));
          if (nextIndex === -1) {
            setVoted(true);
          } else {
            setCurrentRoleIndex(nextIndex);
          }
        } else {
          await setDoc(docRef, { userId: auth.currentUser.uid, votedRoles: [] });
        }
      } catch (err) {
        console.error(err);
      }
    };
    checkUserStatus();
  }, [auth.currentUser, roles]);

  // Update current candidate based on input and step
  useEffect(() => {
    const found = candidates.find(c => c.number === input && c.role === step);
    setCurrentCandidate(found || null);
  }, [input, step, candidates]);

  const handleKeyPress = (num: string) => {
    if (input.length < 2) {
      if (audioBeep.current) {
        audioBeep.current.currentTime = 0;
        audioBeep.current.play().catch(() => {});
      }
      setInput(prev => prev + num);
    }
  };

  const handleCorrige = () => {
    if (audioBeep.current) {
      audioBeep.current.currentTime = 0;
      audioBeep.current.play().catch(() => {});
    }
    setInput('');
  };

  const handleBranco = () => {
    if (audioBeep.current) {
      audioBeep.current.currentTime = 0;
      audioBeep.current.play().catch(() => {});
    }
    setInput('BR');
  };

  const handleConfirma = async () => {
    if (!auth.currentUser) return;
    if (input === '') return;

    setLoading(true);
    try {
      const voteData = {
        candidateId: currentCandidate ? currentCandidate.id : (input === 'BR' ? 'BRANCO' : 'NULO'),
        role: step,
        voterId: auth.currentUser.uid,
        timestamp: serverTimestamp(),
      };

      await addDoc(collection(db, 'votes'), voteData);

      const voterRef = doc(db, 'voters', auth.currentUser.uid);
      await updateDoc(voterRef, {
        votedRoles: arrayUnion(step)
      });

      setVotedRoles(prev => [...prev, step]);

      if (currentRoleIndex === roles.length - 1) {
        if (audioEnd.current) {
          audioEnd.current.currentTime = 0;
          audioEnd.current.play().catch(() => {});
        }
        setVoted(true);
      } else {
        if (audioBeep.current) {
          audioBeep.current.currentTime = 0;
          audioBeep.current.play().catch(() => {});
        }
        setCurrentRoleIndex(prev => prev + 1);
        setInput('');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'votes');
    } finally {
      setLoading(false);
    }
  };

  if (!auth.currentUser) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-neutral-900 rounded-3xl border border-[#141414]/10 dark:border-white/10 shadow-sm transition-colors">
        <ShieldAlert size={48} className="text-amber-500 mb-4" />
        <h2 className="text-2xl font-bold mb-2">Identificação Necessária</h2>
        <p className="text-neutral-500 dark:text-neutral-400 text-center max-w-sm mb-6">
          Para garantir a integridade da votação, você precisa estar autenticado para acessar a urna.
        </p>
      </div>
    );
  }

  if (voted) {
    return (
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="flex flex-col items-center justify-center p-20 bg-white dark:bg-neutral-900 rounded-[40px] border border-[#141414]/10 dark:border-white/10 shadow-xl text-center transition-colors"
      >
        <div className="w-24 h-24 bg-green-500 text-white rounded-full flex items-center justify-center mb-8 shadow-lg shadow-green-200 dark:shadow-green-900/20">
          <CheckCircle size={48} />
        </div>
        <h2 className="text-6xl font-black mb-4 tracking-tighter uppercase dark:text-white">FIM</h2>
        <p className="text-xl text-neutral-400 dark:text-neutral-500 font-medium tracking-tight">VOTOU</p>
      </motion.div>
    );
  }

  return (
    <div className="grid lg:grid-cols-[1fr_400px] gap-8 max-w-6xl mx-auto items-start">
      {/* Visual Instruction / Help */}
      <div className="hidden lg:block space-y-6">
        <div className="bg-white dark:bg-neutral-900 p-8 rounded-3xl border border-[#141414]/10 dark:border-white/10 shadow-sm transition-colors">
          <div className="flex items-center gap-2 mb-6 text-[#5A5A40] dark:text-[#AFAFA0]">
            <Info size={20} />
            <h3 className="font-bold uppercase tracking-wider text-xs">Instruções</h3>
          </div>
          <ul className="space-y-4 text-sm font-medium text-neutral-600 dark:text-neutral-400">
            <li className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-[10px]">1</span>
              Digite o número do seu candidato usando o teclado numérico.
            </li>
            <li className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-[10px]">2</span>
              Confira os dados que aparecerão na tela.
            </li>
            <li className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-[10px]">3</span>
              Pressione <span className="text-green-600 dark:text-green-400 uppercase">Confirma</span> para registrar o voto.
            </li>
            <li className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-[10px]">4</span>
              Use <span className="text-red-500 dark:text-red-400 uppercase">Corrige</span> se cometer algum erro.
            </li>
          </ul>
        </div>

        <div className="bg-[#141414] dark:bg-black p-8 rounded-3xl text-white shadow-xl relative overflow-hidden transition-colors">
          <div className="relative z-10">
            <h4 className="text-xs uppercase font-mono tracking-[0.3em] opacity-40 mb-4">Integridade de Dados</h4>
            <p className="text-lg font-light leading-relaxed">
              Este sistema utiliza <span className="text-[#5A5A40] dark:text-[#AFAFA0] font-bold">criptografia de ponta</span> e validação em tempo real para garantir que cada cidadão possa votar apenas uma vez por cargo.
            </p>
          </div>
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <ShieldAlert size={120} />
          </div>
        </div>
      </div>

      {/* The Machine */}
      <div className="bg-[#E4E3E0] dark:bg-[#2A2A2A] p-6 rounded-[32px] shadow-2xl border-t border-white dark:border-neutral-700 border-8 relative group transition-colors">
        <div className="absolute inset-0 bg-black/5 dark:bg-white/5 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity rounded-[24px]"></div>
        
        {/* Screen Area */}
        <div className="bg-[#f5f5f0] border-4 border-[#141414]/10 rounded-xl h-[400px] mb-8 p-8 flex flex-col shadow-inner overflow-hidden relative urna-monitor">
          <div className="absolute inset-0 pointer-events-none opacity-[0.03] z-40 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,3px_100%]"></div>
          
          <div className="flex justify-between items-start mb-6 text-black">
            <h3 className="text-2xl font-black uppercase tracking-tighter opacity-80 select-none">
              {step || 'Carregando...'}
            </h3>
            {input === 'BR' && (
               <motion.div initial={{opacity:0}} animate={{opacity:1}} className="text-4xl font-black text-neutral-400">BRANCO</motion.div>
            )}
          </div>

          {!input && (
            <div className="mt-12">
              <p className="text-sm uppercase font-bold tracking-widest opacity-30 mb-8">Número:</p>
              <div className="flex gap-2">
                <div className="w-12 h-16 border-2 border-[#141414]/20 flex items-center justify-center text-4xl font-mono"></div>
                <div className="w-12 h-16 border-2 border-[#141414]/20 flex items-center justify-center text-4xl font-mono"></div>
              </div>
            </div>
          )}

          {input && input !== 'BR' && (
            <div className="flex-1 flex flex-col">
              <div className="flex gap-2 mb-8">
                {input.split('').map((char, i) => (
                  <div key={i} className="w-12 h-16 border-2 border-[#141414] flex items-center justify-center text-4xl font-mono bg-white text-black">
                    {char}
                  </div>
                ))}
                {input.length < 2 && (
                   <div className="w-12 h-16 border-2 border-[#141414]/20 flex items-center justify-center text-4xl font-mono animate-pulse text-black">
                     _
                   </div>
                )}
              </div>

              <AnimatePresence mode="wait">
                {currentCandidate ? (
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="flex gap-6 items-center"
                  >
                    <div className="w-32 h-40 bg-neutral-200 rounded-lg overflow-hidden border-2 border-white shadow-md">
                      <img src={currentCandidate.photoUrl} alt={currentCandidate.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="text-black">
                      <p className="text-xs uppercase font-bold tracking-widest opacity-40 mb-1">Candidato:</p>
                      <h4 className="text-2xl font-black leading-tight uppercase tracking-tight mb-2">{currentCandidate.name}</h4>
                      <p className="text-xs uppercase font-bold tracking-widest opacity-40 mb-1">Partido:</p>
                      <p className="font-bold text-lg">{currentCandidate.party}</p>
                    </div>
                  </motion.div>
                ) : input.length === 2 ? (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-4 p-4 border-2 border-red-500 bg-red-50 text-red-600 rounded-xl"
                  >
                    <p className="font-bold text-xl uppercase tracking-tighter">VOTO NULO</p>
                    <p className="text-sm">Número não corresponde a nenhum candidato ativo.</p>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          )}

          {/* Screen Bottom Help */}
          <div className="mt-auto border-t border-[#141414]/5 pt-6 text-[10px] space-y-1 text-black">
             <p className="uppercase font-bold tracking-wider opacity-60">Pressione:</p>
             <p className="flex items-center gap-2">
               <span className="w-2 h-2 rounded-full bg-green-500"></span> CONFIRMA para confirmar este voto
             </p>
             <p className="flex items-center gap-2">
               <span className="w-2 h-2 rounded-full bg-red-500"></span> CORRIGE para reiniciar este voto
             </p>
          </div>
        </div>

        {/* Keypad Area */}
        <div className="bg-[#3A3D42] p-8 rounded-2xl shadow-xl border-t border-[#141414]/40">
          <div className="grid grid-cols-3 gap-3 mb-8 max-w-[280px] mx-auto">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((num) => (
              <button
                key={num}
                onClick={() => handleKeyPress(num.toString())}
                className={`w-16 h-14 bg-[#141414] text-white rounded-md flex items-center justify-center text-xl font-bold shadow-[0_4px_0_rgba(0,0,0,1)] active:shadow-none active:translate-y-1 transition-all ${num === 0 ? 'col-start-2' : ''}`}
              >
                {num}
              </button>
            ))}
          </div>

          <div className="flex gap-2 justify-center">
            <button
              onClick={handleBranco}
              className="px-4 h-12 bg-[#FFFFFF] text-[#141414] text-[10px] font-black uppercase rounded shadow-[0_4px_0_rgba(0,0,0,0.2)] active:shadow-none active:translate-y-1 transition-all"
            >
              Branco
            </button>
            <button
              onClick={handleCorrige}
              className="px-4 h-12 bg-[#FF4444] text-white text-[10px] font-black uppercase rounded shadow-[0_4px_0_#CC3333] active:shadow-none active:translate-y-1 transition-all"
            >
              Corrige
            </button>
            <button
              disabled={loading || (input.length < 2 && input !== 'BR')}
              onClick={handleConfirma}
              className="px-8 h-16 bg-[#00A95C] text-white text-xs font-black uppercase rounded-lg shadow-[0_6px_0_#007F45] active:shadow-none active:translate-y-1 transition-all flex items-center justify-center disabled:opacity-50 disabled:translate-y-0 disabled:shadow-none"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                'Confirma'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
