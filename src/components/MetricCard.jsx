import React from "react";

export default function MetricCard({ title, value, targetText, icon: Icon, glowColor = "blue", statusText, isTargetHit }) {
  // Map glowColor to index.css glow styles
  const glowClasses = {
    green: "cyber-glow-green border-cyber-green/20",
    blue: "cyber-glow-blue border-cyber-blue/20",
    red: "cyber-glow-red border-cyber-red/20",
    orange: "cyber-glow-orange border-cyber-orange/20",
    purple: "cyber-glow-purple border-cyber-purple/20"
  };

  const textColors = {
    green: "text-cyber-green",
    blue: "text-cyber-blue",
    red: "text-cyber-red",
    orange: "text-cyber-orange",
    purple: "text-cyber-purple"
  };

  return (
    <div className={`glass-panel rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between h-40 tech-borders ${glowClasses[glowColor] || glowClasses.blue}`}>
      <div className="tech-corner-bottom"></div>
      {/* Top Section: Icon & Target */}
      <div className="flex justify-between items-start">
        <span className="text-sm font-semibold tracking-wider text-white/50 uppercase font-mono">
          {title}
        </span>
        <div className={`p-2 rounded-lg bg-white/5 ${textColors[glowColor]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>

      {/* Middle Section: Main Value */}
      <div className="my-2">
        <span className="text-3xl font-extrabold tracking-tight text-white font-mono">
          {value}
        </span>
      </div>

      {/* Bottom Section: Target and badge */}
      <div className="flex justify-between items-center text-xs font-mono border-t border-white/5 pt-2">
        <span className="text-white/40">
          Target: {targetText}
        </span>
        {statusText && (
          <span className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-bold ${
            isTargetHit 
              ? 'bg-cyber-green/10 text-cyber-green border border-cyber-green/20' 
              : 'bg-cyber-red/10 text-cyber-red border border-cyber-red/20'
          }`}>
            {statusText}
          </span>
        )}
      </div>
    </div>
  );
}
