
import React from 'react';
import { ICard, CardType } from '../types';

export const SmartCard: React.FC<{ card: ICard }> = ({ card }) => {
  const isStudent = card.type === CardType.STUDENT;
  
  return (
    <div className={`relative w-[340px] h-52 rounded-[2rem] shadow-2xl p-7 text-white overflow-hidden transition-all hover:scale-105 border border-zinc-800 ${
      isStudent ? 'bg-gradient-to-br from-orange-600 to-zinc-950' : 'bg-gradient-to-br from-zinc-800 to-zinc-950'
    }`}>
      {/* Design Overlay */}
      <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
        <i className="fas fa-bus text-[150px] -mr-20 -mt-20"></i>
      </div>
      
      <div className="flex justify-between items-start relative z-10">
        <div className="flex flex-col">
          <span className="text-[10px] font-black opacity-40 uppercase tracking-[0.4em] mb-1">PBT Metro Network</span>
          <span className="text-xl font-black tracking-tighter uppercase italic text-orange-500">{isStudent ? 'STUDENT IDENTITY' : 'NETWORK PASS'}</span>
        </div>
        <div className="bg-zinc-900/80 p-3 rounded-2xl border border-white/5 shadow-xl">
          <i className={`fas ${isStudent ? 'fa-graduation-cap text-orange-500' : 'fa-id-badge text-zinc-500'} text-xl`}></i>
        </div>
      </div>

      <div className="mt-4 relative z-10">
        <p className="text-[9px] opacity-30 uppercase font-black tracking-widest mb-1">Legal Holder</p>
        <p className="text-lg font-black tracking-tight truncate">{card.holderName}</p>
        
        {isStudent && (
          <div className="flex gap-6 mt-3 pt-3 border-t border-white/5">
            <div>
              <p className="text-[8px] opacity-30 uppercase font-black">ID #</p>
              <p className="text-[10px] font-mono font-bold text-amber-400">{card.studentId}</p>
            </div>
            <div className="max-w-[140px]">
              <p className="text-[8px] opacity-30 uppercase font-black">Institution</p>
              <p className="text-[10px] font-bold truncate">{card.institution}</p>
            </div>
          </div>
        )}
      </div>

      <div className="absolute bottom-6 left-7 right-7 flex justify-between items-end relative z-10">
        <div>
          <p className="font-mono text-[10px] tracking-widest text-white/20 font-black">{card.id}</p>
          <p className="text-[8px] font-black opacity-20 uppercase mt-1 italic">Valid Unit: PBT Node-26</p>
        </div>
        <div className="text-right">
          <p className="text-[9px] font-black opacity-30 uppercase mb-1">Asset Balance</p>
          <p className="text-3xl font-black text-orange-500 leading-none">Rs {card.balance.toFixed(2)}</p>
        </div>
      </div>
    </div>
  );
};

export const Receipt: React.FC<{ ticket: any }> = ({ ticket }) => {
  return (
    <div className="thermal-paper-feed bg-white w-[300px] mx-auto border-t-[12px] border-zinc-950 relative">
      <div className="thermal-content-reveal p-8 text-zinc-900 font-mono text-[11px]">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="font-black text-lg tracking-tighter uppercase italic">METRO PAKISTAN</div>
          <p className="text-[9px] font-bold uppercase opacity-60">Transit Authority Unit: Node-01</p>
          <div className="my-3 border-y border-zinc-200 py-1 font-black text-[9px] tracking-widest uppercase">BOARDING RECORD</div>
        </div>

        {/* Data */}
        <div className="space-y-2">
          <div className="flex justify-between text-[9px]">
            <span className="opacity-50">TXN_ID:</span>
            <span className="font-black">{ticket.id}</span>
          </div>
          <div className="flex justify-between text-[9px]">
            <span className="opacity-50">STAMP:</span>
            <span className="font-bold">{ticket.timestamp}</span>
          </div>
          
          <div className="my-5 border-y border-zinc-900 py-4 bg-zinc-50 px-3 relative">
            <div className="flex justify-between font-black text-sm mb-3">
              <span>BOARD {ticket.startStop}</span>
              <span>→</span>
              <span>DROP {ticket.endStop}</span>
            </div>
            <div className="flex justify-between items-baseline opacity-70">
              <span className="text-[9px] uppercase font-bold">Base Distance Charge:</span>
              <span className="font-bold">Rs {ticket.distFare.toFixed(2)}</span>
            </div>
          </div>

          <div className="flex justify-between text-2xl font-black pt-2 border-t border-dashed border-zinc-300 mt-4 leading-none">
            <span className="tracking-tighter uppercase">Total:</span>
            <span>Rs {ticket.totalFare.toFixed(2)}</span>
          </div>
          <p className="text-[9px] text-right font-black uppercase mt-2 italic opacity-60">
            * Paid via {ticket.paymentMethod}
          </p>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center space-y-4">
          <div className="flex flex-col items-center gap-1">
             <div className="h-8 w-48 bg-zinc-950 flex items-end justify-between px-1 pb-1 overflow-hidden opacity-90">
               {[...Array(25)].map((_, i) => (
                 <div key={i} className="bg-white" style={{ width: i % 3 === 0 ? '3px' : '1px', height: `${40 + Math.random() * 60}%` }}></div>
               ))}
             </div>
             <p className="text-[8px] font-black opacity-30 tracking-[0.3em] uppercase">PBT_SECURE_AUTH</p>
          </div>
          <p className="text-[9px] font-bold opacity-40 uppercase tracking-widest pt-4 border-t border-zinc-100">Enjoy Your Ride</p>
        </div>
      </div>
      <div className="thermal-cut-edge transform rotate-180"></div>
    </div>
  );
};
