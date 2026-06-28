import React from "react";
import { Terminal, ShieldAlert, Sparkles, AlertTriangle } from "lucide-react";

export default function CriticFeed({ critique, latestScore, activeCritic }) {
  const isHighPerformance = latestScore >= 80;

  // Custom styling per critic personality
  const criticStyles = {
    drill: {
      glow: isHighPerformance ? 'bg-cyber-green' : 'bg-cyber-red',
      label: isHighPerformance ? 'bg-cyber-green/10 text-cyber-green border border-cyber-green/20' : 'bg-cyber-red/10 text-cyber-red border border-cyber-red/20',
      title: "AI DRILL SERGEANT",
      titleColor: isHighPerformance ? 'text-cyber-green' : 'text-cyber-red',
      iconColor: isHighPerformance ? 'text-cyber-green' : 'text-cyber-red'
    },
    analytical: {
      glow: 'bg-cyber-blue',
      label: 'bg-cyber-blue/10 text-cyber-blue border border-cyber-blue/20',
      title: "AI STRATEGIST V1.0",
      titleColor: 'text-cyber-blue',
      iconColor: 'text-cyber-blue'
    },
    empathetic: {
      glow: 'bg-cyber-purple',
      label: 'bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/20',
      title: "AI EMPATHETIC COACH",
      titleColor: 'text-cyber-purple',
      iconColor: 'text-cyber-purple'
    }
  };

  const style = criticStyles[activeCritic] || criticStyles.drill;

  return (
    <div className="glass-panel rounded-2xl p-6 relative overflow-hidden border border-white/5 tech-borders">
      <div className="tech-corner-bottom"></div>
      {/* Background glow effects */}
      <div className={`absolute top-0 right-0 w-32 h-32 blur-3xl opacity-20 rounded-full ${style.glow}`}></div>

      {/* Title */}
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/5">
        <div className="flex items-center gap-2">
          <Terminal className={`h-5 w-5 ${style.iconColor}`} />
          <h3 className={`text-sm font-bold uppercase tracking-widest font-mono ${style.titleColor}`}>
            {style.title}
          </h3>
        </div>
        <span className={`text-[10px] font-mono py-1 px-2 rounded font-bold uppercase ${style.label}`}>
          {isHighPerformance ? 'STATUS: NOMINAL' : 'STATUS: DEFICIT'}
        </span>
      </div>

      {/* Feed content */}
      <div className="space-y-4 font-mono text-sm">
        {critique && critique.length > 0 ? (
          critique.map((line, index) => {
            const isWarning = line.includes("FAIL") || line.includes("LEAK") || line.includes("DEFICIT") || line.includes("OVERRUN") || line.includes("SLIPPAGE");
            
            return (
              <div 
                key={index}
                className={`p-4 rounded-xl border flex gap-3 ${
                  isWarning 
                    ? 'bg-cyber-red/5 border-cyber-red/15 text-cyber-red/90' 
                    : 'bg-cyber-green/5 border-cyber-green/15 text-cyber-green/90'
                }`}
              >
                {isWarning ? (
                  <AlertTriangle className="h-5 w-5 text-cyber-red shrink-0 mt-0.5" />
                ) : (
                  <Sparkles className="h-5 w-5 text-cyber-green shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="text-xs text-white/40 mb-1">
                    [DIAGNOSTIC REPORT #{index + 1}]
                  </div>
                  <p className="leading-relaxed">{line}</p>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-6 text-white/30">
            No diagnostic feed available.
          </div>
        )}
      </div>

      {/* Critical Teardown Warning */}
      {!isHighPerformance && (
        <div className="mt-5 p-3.5 bg-cyber-orange/5 border border-cyber-orange/15 rounded-xl flex gap-2.5 text-xs text-cyber-orange">
          <ShieldAlert className="h-4.5 w-4.5 shrink-0" />
          <div className="font-mono">
            <span className="font-bold uppercase block mb-0.5">CRITICAL DEFICIT TRIGGERED:</span>
            Discipline score dropped below 80% ({latestScore}%). This is a hyper-growth sprint phase. Adjust wake time and digital parameters to recover sprint velocity.
          </div>
        </div>
      )}
    </div>
  );
}
