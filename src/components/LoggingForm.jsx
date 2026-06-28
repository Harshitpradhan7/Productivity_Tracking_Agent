import React, { useState, useEffect } from "react";
import { X, Flame, Zap, ShieldAlert, Award } from "lucide-react";

export default function LoggingForm({ isOpen, onClose, currentSettings, onSubmitSuccess, history = [] }) {
  const getTodayStr = () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const [logDate, setLogDate] = useState(getTodayStr());
  const [wakeTime, setWakeTime] = useState("04:30");
  const [screenTime, setScreenTime] = useState(120);
  const [socialTime, setSocialTime] = useState(0);
  const [morningMins, setMorningMins] = useState(180);
  const [nightMins, setNightMins] = useState(60);
  const [completedTasks, setCompletedTasks] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Real-time local score preview calculation
  const [previewScore, setPreviewScore] = useState(100);

  // Default date to today on open
  useEffect(() => {
    if (isOpen) {
      setLogDate(getTodayStr());
    }
  }, [isOpen]);

  // Sync state values when drawer is opened or logDate changes
  useEffect(() => {
    if (isOpen) {
      const existing = history.find(entry => entry.Date === logDate);
      if (existing) {
        setWakeTime(existing.Wake_Time || "08:00");
        setScreenTime(existing.Screen_Time_Mins || 0);
        setSocialTime(existing.Social_Media_Mins || 0);
        setMorningMins(existing.Morning_Zone_Mins || 0);
        setNightMins(existing.Night_Zone_Mins || 0);
        setCompletedTasks(existing.Tasks_Completed || []);
      } else if (currentSettings) {
        setWakeTime(currentSettings.wake_target || "04:30");
        setScreenTime(currentSettings.screen_target || 120);
        setMorningMins(currentSettings.morning_target || 180);
        setNightMins(currentSettings.night_target || 60);
        setSocialTime(0);
        setCompletedTasks([]);
      }
    }
  }, [isOpen, logDate, currentSettings, history]);

  // Compute preview score in real time
  useEffect(() => {
    if (!currentSettings) return;

    const wakeTarget = currentSettings.wake_target || "04:30";
    const screenTarget = currentSettings.screen_target || 120;
    const morningTarget = currentSettings.morning_target || 180;
    const nightTarget = currentSettings.night_target || 60;
    const checklistItems = currentSettings.checklist_items || [];

    // 1. Wake Time Score (Binary: 1.0 if on time, 0.0 if late)
    const wakeScore = wakeTime <= wakeTarget ? 1.0 : 0.0;
    
    // 2. Digital Control Score
    let digitalScore = 0.0;
    if (socialTime > 0) {
      digitalScore = 0.0;
    } else if (screenTime <= screenTarget) {
      digitalScore = 1.0;
    } else if (screenTime <= screenTarget * 2) {
      digitalScore = 0.5;
    } else {
      digitalScore = 0.0;
    }

    // 3. Production Score
    const targetProdMins = Number(morningTarget) + Number(nightTarget);
    const actualProdMins = Number(morningMins) + Number(nightMins);
    const prodScore = targetProdMins > 0 ? Math.min(actualProdMins / targetProdMins, 1.0) : 1.0;

    // Base Score
    const baseScore = ((wakeScore * 0.3) + (digitalScore * 0.3) + (prodScore * 0.4)) * 100;
    
    // Penalties (Deductions)
    const socialPenalty = Number(socialTime) * 1.0;
    const screenExcess = Math.max(0, Number(screenTime) - screenTarget);
    const screenPenalty = screenExcess * 0.2;
    
    // Checklist Habits Bonus
    let checklistBonus = 0;
    checklistItems.forEach(item => {
      if (completedTasks.includes(item.id)) {
        checklistBonus += item.score_bonus;
      }
    });

    const finalScore = baseScore - socialPenalty - screenPenalty + checklistBonus;
    setPreviewScore(Math.round(finalScore * 100) / 100);
  }, [wakeTime, screenTime, socialTime, morningMins, nightMins, completedTasks, currentSettings]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch("http://127.0.0.1:8000/api/log", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          date: logDate,
          wake_time: wakeTime,
          screen_time: Number(screenTime),
          social_time: Number(socialTime),
          morning_mins: Number(morningMins),
          night_mins: Number(nightMins),
          tasks_completed: completedTasks
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to submit daily metrics");
      }

      const result = await response.json();
      if (result.status === "SUCCESS") {
        onSubmitSuccess(result.dashboard);
        onClose();
      } else {
        throw new Error(result.message || "Failed to log entry");
      }
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Get score color
  const getScoreColor = (score) => {
    if (score >= 90) return "text-cyber-green";
    if (score >= 70) return "text-cyber-orange";
    return "text-cyber-red";
  };

  const getScoreBg = (score) => {
    if (score >= 90) return "bg-cyber-green/10 border-cyber-green/30";
    if (score >= 70) return "bg-cyber-orange/10 border-cyber-orange/30";
    return "bg-cyber-red/10 border-cyber-red/30";
  };

  const wakeTargetVal = currentSettings?.wake_target || "04:30";
  const screenTargetVal = currentSettings?.screen_target || 120;
  const morningTargetVal = currentSettings?.morning_target || 180;
  const nightTargetVal = currentSettings?.night_target || 60;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm transition-all duration-300">
      {/* Background click listener to close */}
      <div className="absolute inset-0" onClick={onClose}></div>

      {/* Drawer */}
      <div className="relative h-full w-full max-w-md border-l border-white/10 bg-cyber-bg/95 p-6 shadow-2xl flex flex-col justify-between overflow-y-auto animate-slide-in">
        <div>
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
            <div className="flex items-center gap-2">
              <Flame className="h-6 w-6 text-cyber-orange animate-pulse" />
              <h2 className="text-xl font-bold tracking-wider text-white">LOG NIGHTLY EXECUTION</h2>
            </div>
            <button 
              onClick={onClose} 
              className="text-white/40 hover:text-white hover:bg-white/5 p-1 rounded-lg transition"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Form */}
          <form id="daily-log-form" onSubmit={handleSubmit} className="space-y-6">
            
            {/* Real-time score calculator badge */}
            <div className={`border p-4 rounded-xl flex items-center justify-between transition-all duration-300 ${getScoreBg(previewScore)}`}>
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-cyber-blue" />
                <div>
                  <div className="text-xs text-white/50 uppercase font-mono tracking-wider">Estimated Score</div>
                  <div className="text-xs text-white/40">Dynamic client-side preview</div>
                </div>
              </div>
              <div className="text-right">
                <span className={`text-4xl font-extrabold font-mono tracking-tighter ${getScoreColor(previewScore)}`}>
                  {previewScore}%
                </span>
              </div>
            </div>

            {/* Target Log Date */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-mono">
                <label className="text-white/80 font-medium">Target Log Date</label>
                {history.some(entry => entry.Date === logDate) && (
                  <span className="text-cyber-blue text-xs uppercase font-bold animate-pulse">
                    [EDITING EXISTING LOG]
                  </span>
                )}
              </div>
              <input
                type="date"
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                required
                className="w-full bg-[#16161A] border border-white/10 rounded-lg p-3 text-white font-mono focus:outline-none focus:border-cyber-blue"
              />
            </div>

            {/* Wake Up Time */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-mono">
                <label className="text-white/80 font-medium">Wake-Up Time</label>
                <span className={`text-xs ${wakeTime <= wakeTargetVal ? "text-cyber-green" : "text-cyber-red"}`}>
                  Target: &lt;= {wakeTargetVal} AM
                </span>
              </div>
              <input
                type="time"
                value={wakeTime}
                onChange={(e) => setWakeTime(e.target.value)}
                required
                className="w-full bg-[#16161A] border border-white/10 rounded-lg p-3 text-white font-mono focus:outline-none focus:border-cyber-blue"
              />
            </div>

            {/* Total Screen Time */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-mono">
                <label className="text-white/80 font-medium">Total Screen Time</label>
                <span className="text-cyber-blue">{screenTime} mins</span>
              </div>
              <input
                type="range"
                min="0"
                max="480"
                step="10"
                value={screenTime}
                onChange={(e) => setScreenTime(e.target.value)}
                className="w-full accent-cyber-blue"
              />
              <div className="flex justify-between text-[10px] text-white/40 font-mono">
                <span>0 min</span>
                <span className="text-cyber-green">{screenTargetVal} min (Target)</span>
                <span>480 min</span>
              </div>
            </div>

            {/* Social Media Minutes */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-mono">
                <label className="text-white/80 font-medium">Social Media Minutes</label>
                <span className={`font-bold ${socialTime > 0 ? "text-cyber-red" : "text-cyber-green"}`}>
                  {socialTime} mins
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="180"
                step="5"
                value={socialTime}
                onChange={(e) => setSocialTime(e.target.value)}
                className="w-full accent-cyber-red"
              />
              <div className="flex justify-between text-[10px] text-white/40 font-mono">
                <span className="text-cyber-green">0 min (Target)</span>
                <span>90 min</span>
                <span>180 min</span>
              </div>
              {socialTime > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-cyber-red/80 bg-cyber-red/5 p-2 rounded-lg border border-cyber-red/20 font-mono">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>Dopamine leak! Social media gives 0% digital score & -1pt/min penalty.</span>
                </div>
              )}
            </div>

            {/* Creator Chamber minutes */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-mono">
                <label className="text-white/80 font-medium">Creator Chamber Mins (Video)</label>
                <span className="text-cyber-purple">{morningMins} mins</span>
              </div>
              <input
                type="range"
                min="0"
                max="240"
                step="10"
                value={morningMins}
                onChange={(e) => setMorningMins(e.target.value)}
                className="w-full accent-cyber-purple"
              />
              <div className="flex justify-between text-[10px] text-white/40 font-mono">
                <span>0 min</span>
                <span>{morningTargetVal} min (Target)</span>
                <span>240 min</span>
              </div>
            </div>

            {/* SaaS Mins */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-mono">
                <label className="text-white/80 font-medium">SaaS Core Engineering</label>
                <span className="text-cyber-blue">{nightMins} mins</span>
              </div>
              <input
                type="range"
                min="0"
                max="120"
                step="5"
                value={nightMins}
                onChange={(e) => setNightMins(e.target.value)}
                className="w-full accent-cyber-blue"
              />
              <div className="flex justify-between text-[10px] text-white/40 font-mono">
                <span>0 min</span>
                <span>{nightTargetVal} min (Target)</span>
                <span>120 min</span>
              </div>
            </div>

            {/* Daily Habit Checklist */}
            {currentSettings?.checklist_items?.length > 0 && (
              <div className="space-y-3 pt-2">
                <label className="text-sm text-white/80 font-medium font-mono border-b border-white/5 pb-1 block">
                  Daily Habit Bonuses
                </label>
                <div className="space-y-2">
                  {currentSettings.checklist_items.map((item) => (
                    <label 
                      key={item.id} 
                      className={`flex items-center justify-between p-3 rounded-xl border font-mono text-xs cursor-pointer transition ${
                        completedTasks.includes(item.id)
                          ? 'bg-cyber-green/5 border-cyber-green/20 text-cyber-green'
                          : 'bg-white/[0.02] border-white/5 text-white/60 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={completedTasks.includes(item.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setCompletedTasks([...completedTasks, item.id]);
                            } else {
                              setCompletedTasks(completedTasks.filter(id => id !== item.id));
                            }
                          }}
                          className="accent-cyber-green cursor-pointer"
                        />
                        <span>{item.text}</span>
                      </div>
                      <span className="font-bold">+{item.score_bonus} pts</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div className="text-sm text-cyber-red bg-cyber-red/10 p-3 rounded-lg border border-cyber-red/20 font-mono">
                {error}
              </div>
            )}
          </form>
        </div>

        {/* Footer Submit Button */}
        <div className="mt-8 border-t border-white/10 pt-4 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-lg bg-white/5 border border-white/10 text-white font-semibold hover:bg-white/10 transition cursor-pointer font-mono text-xs uppercase"
          >
            CANCEL
          </button>
          <button
            type="submit"
            form="daily-log-form"
            disabled={isSubmitting}
            className="flex-2 py-3 px-4 rounded-lg bg-cyber-green text-[#0A0A0C] font-extrabold hover:bg-[#00E55C] transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-cyber-green-glow disabled:opacity-50 font-mono text-xs uppercase"
          >
            <Award className="h-5 w-5" />
            {isSubmitting ? "LOGGING..." : "LOG METRICS"}
          </button>
        </div>
      </div>
    </div>
  );
}
