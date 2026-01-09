
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { CardType, ICard, ITicket, SystemStats, FARE_CONFIG } from './types';
import { SmartCard, Receipt } from './components/CardVisuals';

const SoundEngine = {
  ctx: null as AudioContext | null,
  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  },
  play(type: 'SUCCESS' | 'PRINT' | 'TAP' | 'COIN') {
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    const now = this.ctx.currentTime;
    switch (type) {
      case 'SUCCESS':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
        break;
      case 'PRINT':
        osc.type = 'square';
        osc.frequency.setValueAtTime(120, now);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.linearRampToValueAtTime(0, now + 2.0);
        osc.start(now);
        osc.stop(now + 2.0);
        break;
      case 'TAP':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
        break;
      case 'COIN':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
        break;
    }
  }
};

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [cards, setCards] = useState<ICard[]>([]);
  const [tickets, setTickets] = useState<ITicket[]>([]);
  const [stats, setStats] = useState<SystemStats>({
    cardsIssued: 0,
    ticketsSold: 0,
    totalRevenue: 0
  });

  // Card Form State
  const [newName, setNewName] = useState('');
  const [newBalance, setNewBalance] = useState(1000);
  const [newSid, setNewSid] = useState('');
  const [newInst, setNewInst] = useState('');
  const [issuingType, setIssuingType] = useState<CardType>(CardType.PUBLIC);
  
  // Ticket Form State
  const [startStop, setStartStop] = useState(1);
  const [endStop, setEndStop] = useState(2);
  const [cashInput, setCashInput] = useState(0);
  const [kioskType, setKioskType] = useState<CardType>(CardType.PUBLIC);
  const [lastTicket, setLastTicket] = useState<ITicket | null>(null);

  // Journey Simulation State
  const [journeyStart, setJourneyStart] = useState(1);
  const [journeyEnd, setJourneyEnd] = useState(5);
  const [selectedCardId, setSelectedCardId] = useState('');
  const [isTravelling, setIsTravelling] = useState(false);
  const [busPositionPercentage, setBusPositionPercentage] = useState(0);
  const [dustParticles, setDustParticles] = useState<{id: number, left: number, top: number}[]>([]);
  const particleIdRef = useRef(0);

  useEffect(() => {
    const initAudio = () => SoundEngine.init();
    document.addEventListener('click', initAudio, { once: true });
  }, []);

  useEffect(() => {
    if (!isTravelling) return;
    const interval = setInterval(() => {
      setDustParticles(prev => [
        ...prev.slice(-12),
        { id: particleIdRef.current++, left: busPositionPercentage, top: 40 + (Math.random() * 8) }
      ]);
    }, 120);
    return () => clearInterval(interval);
  }, [isTravelling, busPositionPercentage]);

  const calculateFareDetails = (start: number, end: number, isStudent = false) => {
    const stops = Math.abs(end - start);
    const distanceCharge = stops * FARE_CONFIG.PER_STOP_FARE;
    const finalTotal = isStudent ? distanceCharge * FARE_CONFIG.STUDENT_DISCOUNT : distanceCharge;
    return { stops, distanceCharge, finalTotal, savings: isStudent ? distanceCharge * 0.5 : 0 };
  };

  const kioskLive = useMemo(() => calculateFareDetails(startStop, endStop, kioskType === CardType.STUDENT), [startStop, endStop, kioskType]);
  const changeDue = Math.max(0, cashInput - kioskLive.finalTotal);

  const issueCard = () => {
    if (!newName.trim()) return alert("Enter holder name.");
    if (issuingType === CardType.STUDENT && (!newSid || !newInst)) return alert("Enter Student details.");
    
    const card: ICard = {
      id: `PBT-${issuingType === CardType.PUBLIC ? 'PASS' : 'STUD'}-${Math.floor(1000 + Math.random() * 8999)}`,
      holderName: newName.trim(),
      balance: newBalance,
      type: issuingType,
      issueDate: new Date().toLocaleDateString(),
      studentId: newSid,
      institution: newInst
    };
    setCards([...cards, card]);
    setStats(prev => ({ ...prev, cardsIssued: prev.cardsIssued + 1 }));
    SoundEngine.play('SUCCESS');
    setNewName(''); setNewSid(''); setNewInst('');
    alert(`Card Issued to ${card.holderName}`);
  };

  const handleKioskPrint = () => {
    if (cashInput < kioskLive.finalTotal) return alert('Insufficient Cash Tendered');
    const ticket: ITicket = {
      id: `TXN-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
      startStop, endStop, baseFare: 0, distFare: kioskLive.distanceCharge, totalFare: kioskLive.finalTotal,
      timestamp: new Date().toLocaleString(), paymentMethod: 'CASH'
    };
    SoundEngine.play('PRINT');
    setLastTicket(null);
    setTimeout(() => {
      setLastTicket(ticket);
      setTickets(prev => [...prev, ticket]);
      setStats(prev => ({ ...prev, ticketsSold: prev.ticketsSold + 1, totalRevenue: prev.totalRevenue + kioskLive.finalTotal }));
    }, 50);
  };

  const performJourney = () => {
    const card = cards.find(c => c.id === selectedCardId);
    if (!card) return alert('Tap your Smart Card first.');
    const details = calculateFareDetails(journeyStart, journeyEnd, card.type === CardType.STUDENT);
    if (card.balance < details.finalTotal) return alert('Low Balance. Top-up needed.');

    SoundEngine.play('TAP');
    setBusPositionPercentage(((journeyStart - 1) / 25) * 100);
    setIsTravelling(true);
    setTimeout(() => setBusPositionPercentage(((journeyEnd - 1) / 25) * 100), 100);

    setTimeout(() => {
      setCards(cards.map(c => c.id === card.id ? { ...c, balance: c.balance - details.finalTotal } : c));
      setTickets([...tickets, { ...details, id: `TRIP-${Math.random().toString(36).substr(2, 6).toUpperCase()}`, timestamp: new Date().toLocaleString(), paymentMethod: 'CARD', cardId: card.id, startStop: journeyStart, endStop: journeyEnd, baseFare: 0, distFare: details.distanceCharge, totalFare: details.finalTotal }]);
      setStats(prev => ({ ...prev, ticketsSold: prev.ticketsSold + 1, totalRevenue: prev.totalRevenue + details.finalTotal }));
      setIsTravelling(false);
      SoundEngine.play('SUCCESS');
    }, 2600);
  };

  const pathHighlight = useMemo(() => {
    const s = Math.min(journeyStart, journeyEnd);
    const e = Math.max(journeyStart, journeyEnd);
    const startPct = ((s - 1) / 25) * 100;
    const endPct = ((e - 1) / 25) * 100;
    return { left: `${startPct}%`, width: `${endPct - startPct}%` };
  }, [journeyStart, journeyEnd]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      {/* Navigation - Black/Orange Theme */}
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3 group cursor-pointer" onClick={() => setActiveTab('Dashboard')}>
            <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center text-zinc-950 shadow-[0_0_20px_rgba(249,115,22,0.4)] group-hover:bg-amber-400 transition-all">
              <i className="fas fa-bus text-xl"></i>
            </div>
            <div className="hidden sm:block">
              <h1 className="text-2xl font-black uppercase tracking-tighter italic">PBT Metro</h1>
              <p className="text-[9px] text-orange-500 font-bold tracking-[0.3em] uppercase">Auth. Service</p>
            </div>
          </div>
          <nav className="flex gap-1 p-1 bg-zinc-800/50 rounded-xl border border-zinc-700/50">
            {['Dashboard', 'Issue Cards', 'Ticket', 'Journey', 'Route'].map(t => (
              <button key={t} onClick={() => setActiveTab(t)} className={`px-5 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${activeTab === t ? 'bg-orange-500 text-zinc-950 shadow-lg' : 'text-zinc-500 hover:text-zinc-200'}`}>
                {t}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 mt-10 w-full flex-grow">
        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {[
            { label: 'Active Smart ID Cards', val: stats.cardsIssued, icon: 'fa-id-card', color: 'text-orange-500' },
            { label: 'Network Revenue Pool', val: `Rs ${stats.totalRevenue.toFixed(2)}`, icon: 'fa-wallet', color: 'text-amber-400' },
            { label: 'Successful Boardings', val: stats.ticketsSold, icon: 'fa-ticket-alt', color: 'text-zinc-400' }
          ].map((s, i) => (
            <div key={i} className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center gap-6 shadow-xl transition-transform hover:scale-[1.02]">
              <div className={`${s.color} bg-zinc-800/50 w-14 h-14 rounded-xl flex items-center justify-center text-2xl`}>
                <i className={`fas ${s.icon}`}></i>
              </div>
              <div>
                <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest">{s.label}</p>
                <h3 className="text-2xl font-black">{s.val}</h3>
              </div>
            </div>
          ))}
        </div>

        {activeTab === 'Dashboard' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 p-8 rounded-3xl shadow-2xl">
              <h2 className="text-xl font-black mb-8 flex items-center gap-3 border-b border-zinc-800 pb-4 uppercase italic">
                <i className="fas fa-stream text-orange-500"></i> Terminal Event Log
              </h2>
              <div className="space-y-4 max-h-[500px] overflow-y-auto custom-scrollbar pr-2">
                {tickets.slice().reverse().map((t, idx) => (
                  <div key={idx} className="flex justify-between items-center p-4 bg-zinc-950 border border-zinc-800/50 rounded-xl hover:border-orange-500/30 transition-all">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-zinc-900 flex items-center justify-center text-zinc-600">
                         <i className={`fas ${t.id.startsWith('TRIP') ? 'fa-id-card' : 'fa-receipt'}`}></i>
                      </div>
                      <div>
                        <p className="text-xs font-black uppercase text-zinc-200">Terminal {t.startStop} → {t.endStop}</p>
                        <p className="text-[9px] text-zinc-500 uppercase">{t.timestamp}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-black text-orange-500 font-mono">Rs {t.totalFare.toFixed(2)}</p>
                      <p className="text-[8px] font-black text-zinc-600 uppercase">{t.paymentMethod}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-gradient-to-br from-orange-500 to-amber-500 p-1 rounded-3xl shadow-2xl">
              <div className="bg-zinc-950 w-full h-full rounded-[1.6rem] p-8 flex flex-col items-center justify-center overflow-hidden relative">
                <div className="absolute inset-0 bg-orange-500/5 blur-3xl rounded-full"></div>
                <h3 className="text-zinc-500 font-black text-[10px] uppercase tracking-widest mb-10">Network Integrity</h3>
                <div className="relative w-48 h-48 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="96" cy="96" r="80" stroke="#18181b" strokeWidth="12" fill="transparent" />
                    <circle cx="96" cy="96" r="80" stroke="#f97316" strokeWidth="12" fill="transparent" strokeDasharray={502} strokeDashoffset={502 - (502 * 0.98)} className="drop-shadow-[0_0_8px_rgba(249,115,22,0.8)]" />
                  </svg>
                  <div className="absolute flex flex-col items-center">
                    <span className="text-5xl font-black">98%</span>
                    <span className="text-[9px] font-bold text-orange-500 uppercase">System Nominal</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Issue Cards' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div className="bg-zinc-900 border border-zinc-800 p-10 rounded-3xl shadow-xl">
              <h2 className="text-xl font-black mb-8 uppercase italic border-b border-zinc-800 pb-4">Issue New Identity Asset</h2>
              <div className="space-y-6">
                <div className="flex bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                  <button onClick={() => setIssuingType(CardType.PUBLIC)} className={`flex-1 py-3 rounded-lg text-[10px] font-black uppercase transition-all ${issuingType === CardType.PUBLIC ? 'bg-zinc-800 text-orange-500' : 'text-zinc-600 hover:text-zinc-400'}`}>Public Card</button>
                  <button onClick={() => setIssuingType(CardType.STUDENT)} className={`flex-1 py-3 rounded-lg text-[10px] font-black uppercase transition-all ${issuingType === CardType.STUDENT ? 'bg-orange-500 text-zinc-950' : 'text-zinc-600 hover:text-zinc-400'}`}>Student Card</button>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-2">Legal Holder Name</label>
                  <input type="text" value={newName} onChange={e => setNewName(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-zinc-100 font-bold outline-none focus:border-orange-500 transition-all" placeholder="Enter full name" />
                </div>
                {issuingType === CardType.STUDENT && (
                  <div className="grid grid-cols-2 gap-4 animate-in slide-in-from-top-2">
                    <div>
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-2">Student ID</label>
                      <input type="text" value={newSid} onChange={e => setNewSid(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-zinc-100 font-bold outline-none focus:border-orange-500" placeholder="e.g. STU-1234" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-2">Institution</label>
                      <input type="text" value={newInst} onChange={e => setNewInst(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-zinc-100 font-bold outline-none focus:border-orange-500" placeholder="e.g. NED University" />
                    </div>
                  </div>
                )}
                <div>
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-2">Initial Asset Load (PKR)</label>
                  <input type="number" value={newBalance} onChange={e => setNewBalance(Number(e.target.value))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-zinc-100 text-2xl font-black outline-none focus:border-orange-500" />
                </div>
                <button onClick={issueCard} className="w-full bg-orange-500 text-zinc-950 py-5 rounded-xl font-black uppercase tracking-widest hover:bg-amber-400 active:scale-95 transition-all shadow-xl shadow-orange-500/10">Authorize Card Creation</button>
              </div>
            </div>
            <div className="flex flex-col gap-6 max-h-[600px] overflow-y-auto custom-scrollbar pr-4">
              {cards.map(c => <SmartCard key={c.id} card={c} />)}
              {cards.length === 0 && (
                <div className="h-full border-4 border-dashed border-zinc-800 rounded-3xl flex flex-col items-center justify-center opacity-20 py-20">
                  <i className="fas fa-id-card text-7xl mb-4"></i>
                  <p className="text-[10px] font-black uppercase">No Cards in Registry</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'Ticket' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div className="bg-zinc-900 border border-zinc-800 p-10 rounded-3xl shadow-xl">
              <h2 className="text-xl font-black mb-8 uppercase italic border-b border-zinc-800 pb-4">Thermal Kiosk Console</h2>
              <div className="space-y-8">
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-2">Origin</label>
                    <select value={startStop} onChange={e => setStartStop(Number(e.target.value))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-4 font-bold appearance-none outline-none focus:border-orange-500">
                      {[...Array(26)].map((_, i) => <option key={i+1} value={i+1}>STATION {i+1}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-2">Destination</label>
                    <select value={endStop} onChange={e => setEndStop(Number(e.target.value))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-4 font-bold appearance-none outline-none focus:border-orange-500">
                      {[...Array(26)].map((_, i) => <option key={i+1} value={i+1}>STATION {i+1}</option>)}
                    </select>
                  </div>
                </div>

                <div className="bg-zinc-950 rounded-2xl p-6 border border-zinc-800 shadow-inner">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-[10px] font-black text-orange-500 uppercase tracking-[0.2em]">Calculated Unit Fare</span>
                    <span className={`px-3 py-1 rounded text-[8px] font-black uppercase ${kioskType === CardType.STUDENT ? 'bg-orange-500 text-zinc-950' : 'bg-zinc-800 text-zinc-400'}`}>{kioskType === CardType.STUDENT ? 'Student rate applied' : 'Public rate'}</span>
                  </div>
                  <div className="text-5xl font-black font-mono tracking-tighter text-zinc-100 mb-2">Rs {kioskLive.finalTotal.toFixed(2)}</div>
                  <div className="flex gap-2">
                    <button onClick={() => setKioskType(CardType.PUBLIC)} className={`text-[9px] font-black uppercase px-4 py-2 rounded-lg border transition-all ${kioskType === CardType.PUBLIC ? 'bg-zinc-800 border-zinc-700 text-orange-500' : 'border-zinc-800 text-zinc-600'}`}>Public</button>
                    <button onClick={() => setKioskType(CardType.STUDENT)} className={`text-[9px] font-black uppercase px-4 py-2 rounded-lg border transition-all ${kioskType === CardType.STUDENT ? 'bg-orange-500 border-orange-400 text-zinc-950' : 'border-zinc-800 text-zinc-600'}`}>Student</button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-2">Cash Tendered (PKR)</label>
                    <input type="number" value={cashInput} onChange={e => setCashInput(Number(e.target.value))} className="w-full bg-zinc-950 border border-orange-500/50 rounded-xl p-5 text-zinc-100 text-3xl font-black outline-none focus:border-orange-500" placeholder="0.00" />
                  </div>
                  <div className="flex flex-col justify-end">
                    <label className="text-[10px] font-bold text-amber-500 uppercase tracking-widest block mb-2">Change to Return</label>
                    <div className="p-5 bg-zinc-950 border border-zinc-800 rounded-xl text-3xl font-black text-amber-500 font-mono">Rs {changeDue.toFixed(2)}</div>
                  </div>
                </div>

                <button onClick={handleKioskPrint} className="w-full bg-zinc-100 text-zinc-950 py-5 rounded-xl font-black uppercase tracking-widest hover:bg-orange-500 transition-all flex items-center justify-center gap-3">
                  <i className="fas fa-print"></i> Process & Print Ticket
                </button>
              </div>
            </div>
            <div className="flex flex-col items-center">
              {lastTicket ? <Receipt ticket={lastTicket} /> : (
                <div className="w-72 h-[500px] border-4 border-dashed border-zinc-800 rounded-3xl flex flex-col items-center justify-center text-zinc-800">
                   <i className="fas fa-receipt text-8xl mb-6"></i>
                   <p className="text-[10px] font-black uppercase tracking-widest">Printer Ready</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'Journey' && (
          <div className="bg-zinc-900 border border-zinc-800 p-12 rounded-[2.5rem] shadow-2xl">
            <h2 className="text-3xl font-black mb-12 text-center italic uppercase tracking-tighter">Live Fleet Simulator</h2>
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-12">
              <div className="space-y-8">
                <div>
                  <label className="text-[10px] font-black text-zinc-500 uppercase block mb-2">Validated Identity</label>
                  <select value={selectedCardId} onChange={e => setSelectedCardId(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 p-4 rounded-xl font-black appearance-none outline-none focus:border-orange-500 text-zinc-200">
                    <option value="">-- NO ID SCAN --</option>
                    {cards.map(c => <option key={c.id} value={c.id}>{c.holderName} [{c.type[0]}]</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-zinc-500 uppercase block mb-2">Start Stop</label>
                    <select value={journeyStart} onChange={e => setJourneyStart(Number(e.target.value))} className="w-full bg-zinc-950 border border-zinc-800 p-4 rounded-xl font-bold appearance-none text-zinc-200">
                      {[...Array(26)].map((_, i) => <option key={i+1} value={i+1}>{i+1}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-zinc-500 uppercase block mb-2">End Stop</label>
                    <select value={journeyEnd} onChange={e => setJourneyEnd(Number(e.target.value))} className="w-full bg-zinc-950 border border-zinc-800 p-4 rounded-xl font-bold appearance-none text-zinc-200">
                      {[...Array(26)].map((_, i) => <option key={i+1} value={i+1}>{i+1}</option>)}
                    </select>
                  </div>
                </div>
                <button disabled={isTravelling} onClick={performJourney} className={`w-full py-6 rounded-xl font-black uppercase tracking-[0.2em] transition-all shadow-xl ${isTravelling ? 'bg-zinc-800 text-zinc-600' : 'bg-orange-500 text-zinc-950 hover:bg-amber-400 active:scale-95'}`}>
                  {isTravelling ? 'Vehicle in Transit...' : 'Tap to Board'}
                </button>
              </div>

              <div className="lg:col-span-3">
                <div className="bg-zinc-950 rounded-[2rem] p-16 relative min-h-[400px] flex items-center shadow-inner overflow-hidden">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(249,115,22,0.05)_0%,transparent_70%)]"></div>
                  
                  <div className="w-full h-1 bg-zinc-900 rounded-full relative z-10">
                    <div className="absolute h-full bg-orange-500/40 transition-all duration-700 rounded-full path-glow" style={pathHighlight} />
                    
                    {[...Array(26)].map((_, i) => (
                      <div key={i} className={`absolute w-3 h-3 rounded-full border-2 transition-all -top-1 ${i+1 === journeyStart ? 'bg-amber-400 border-white scale-150 z-20 shadow-[0_0_15px_#fbbf24]' : i+1 === journeyEnd ? 'bg-orange-500 border-white scale-150 z-20 shadow-[0_0_15px_#f97316]' : 'bg-zinc-900 border-zinc-800'}`} style={{ left: `${(i / 25) * 100}%` }}>
                         {(i + 1 === journeyStart || i + 1 === journeyEnd) && <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-[8px] font-black text-zinc-500 uppercase whitespace-nowrap">STN {i+1}</span>}
                      </div>
                    ))}

                    {dustParticles.map(p => <div key={p.id} className="dust-trail-particle w-1.5 h-1.5" style={{ left: `${p.left}%`, top: `${p.top}px` }} />)}

                    <div className="bus-container absolute -top-12 z-30 transition-transform" style={{ left: `${busPositionPercentage}%`, marginLeft: '-20px' }}>
                      <div className="relative p-2 bg-zinc-900 rounded-lg border-2 border-orange-500 shadow-2xl group">
                        <div className="bus-glare"></div>
                        <i className={`fas fa-bus-alt text-2xl text-orange-500 ${isTravelling ? 'animate-bounce' : ''}`}></i>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Route' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-3xl h-fit">
              <h2 className="text-xl font-black mb-8 uppercase italic border-b border-zinc-800 pb-4 text-orange-500">Fare Policy (Unit)</h2>
              <div className="bg-zinc-950 p-6 rounded-2xl border border-zinc-800 flex justify-between items-center mb-6">
                 <div>
                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Base Per-Stop</p>
                    <p className="text-3xl font-black">Rs 4.62</p>
                 </div>
                 <i className="fas fa-tags text-4xl text-zinc-800"></i>
              </div>
              <div className="p-5 rounded-2xl bg-orange-500/10 border border-orange-500/20">
                 <p className="text-[10px] font-black text-orange-500 uppercase mb-2">Student Verification</p>
                 <p className="text-xs font-medium text-zinc-400 leading-relaxed">Present valid Smart ID card at boarding terminal to activate 50% distance-based subsidy instantly.</p>
              </div>
            </div>
            <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 p-8 rounded-3xl max-h-[600px] overflow-y-auto custom-scrollbar">
              <h3 className="text-xl font-black mb-8 uppercase italic border-b border-zinc-800 pb-4 text-zinc-500">System Node Directory</h3>
              <div className="grid grid-cols-2 gap-4">
                 {[...Array(26)].map((_, i) => (
                   <div key={i} className="p-4 bg-zinc-950 border border-zinc-800/50 rounded-xl flex justify-between items-center group hover:border-orange-500/50 transition-all">
                      <span className="text-zinc-500 font-mono font-bold text-xs">#{String(i+1).padStart(2,'0')}</span>
                      <span className="font-black text-xs uppercase text-zinc-300">STATION DELTA-{String.fromCharCode(65+i)}</span>
                      <span className="text-orange-500 font-black font-mono text-xs">{i}km</span>
                   </div>
                 ))}
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="mt-20 border-t border-zinc-900 py-10 text-center opacity-40">
        <p className="text-[10px] font-black uppercase tracking-[0.4em]">© 2024 Metro Authority Pakistan • Node-Z Simulation</p>
      </footer>
    </div>
  );
};

export default App;
