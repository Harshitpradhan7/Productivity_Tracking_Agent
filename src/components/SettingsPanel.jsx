import React, { useState, useEffect } from "react";
import { X, Save, Plus, Trash2, Shield, Activity, Clock, Monitor, Sparkles, Download, Upload } from "lucide-react";

export default function SettingsPanel({ isOpen, onClose, currentSettings, onSettingsSaved }) {
  const [wakeTarget, setWakeTarget] = useState("04:30");
  const [screenTarget, setScreenTarget] = useState(120);
  const [morningTarget, setMorningTarget] = useState(180);
  const [nightTarget, setNightTarget] = useState(60);
  const [activeCritic, setActiveCritic] = useState("drill");
  const [checklistItems, setChecklistItems] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [importStatus, setImportStatus] = useState("");
  const [importing, setImporting] = useState(false);

  const handleExport = () => {
    window.open("http://127.0.0.1:8000/api/export", "_blank");
  };

  const handleImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImporting(true);
    setImportStatus("");
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("http://127.0.0.1:8000/api/import", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Failed to import CSV data.");
      }

      const result = await response.json();
      if (result.status === "SUCCESS") {
        setImportStatus("Import successful!");
        onSettingsSaved(result.dashboard);
      } else {
        throw new Error(result.message || "Failed to import CSV.");
      }
    } catch (err) {
      setImportStatus(`Error: ${err.message}`);
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  };

  // Initialize form fields when currentSettings changes or panel opens
  useEffect(() => {
    if (currentSettings) {
      setWakeTarget(currentSettings.wake_target || "04:30");
      setScreenTarget(currentSettings.screen_target || 120);
      setMorningTarget(currentSettings.morning_target || 180);
      setNightTarget(currentSettings.night_target || 60);
      setActiveCritic(currentSettings.active_critic || "drill");
      setChecklistItems(currentSettings.checklist_items || []);
    }
  }, [currentSettings, isOpen]);

  if (!isOpen) return null;

  const handleAddTask = () => {
    const newId = `custom_task_${Date.now()}`;
    setChecklistItems([
      ...checklistItems,
      { id: newId, text: "New Daily Habit", score_bonus: 5.0 }
    ]);
  };

  const handleRemoveTask = (id) => {
    setChecklistItems(checklistItems.filter(item => item.id !== id));
  };

  const handleTaskTextChange = (id, newText) => {
    setChecklistItems(checklistItems.map(item => 
      item.id === id ? { ...item, text: newText } : item
    ));
  };

  const handleTaskBonusChange = (id, newBonus) => {
    setChecklistItems(checklistItems.map(item => 
      item.id === id ? { ...item, score_bonus: Number(newBonus) || 0 } : item
    ));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setError("");
    setSuccess(false);

    try {
      const response = await fetch("http://127.0.0.1:8000/api/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          wake_target: wakeTarget,
          screen_target: Number(screenTarget),
          morning_target: Number(morningTarget),
          night_target: Number(nightTarget),
          active_critic: activeCritic,
          checklist_items: checklistItems
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to save sprint configuration");
      }

      const result = await response.json();
      if (result.status === "SUCCESS") {
        setSuccess(true);
        onSettingsSaved(result.dashboard);
        setTimeout(() => {
          setSuccess(false);
          onClose();
        }, 1200);
      } else {
        throw new Error(result.message || "Failed to save settings");
      }
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm transition-all duration-300">
      {/* Click listener to close */}
      <div className="absolute inset-0" onClick={onClose}></div>

      {/* Drawer */}
      <div className="relative h-full w-full max-w-md border-l border-white/10 bg-cyber-bg/95 p-6 shadow-2xl flex flex-col justify-between overflow-y-auto animate-slide-in">
        <div>
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
            <div className="flex items-center gap-2">
              <Shield className="h-6 w-6 text-cyber-blue" />
              <h2 className="text-xl font-bold tracking-wider text-white uppercase font-mono">SPRINT TARGET CONFIG</h2>
            </div>
            <button 
              onClick={onClose} 
              className="text-white/40 hover:text-white hover:bg-white/5 p-1 rounded-lg transition"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Form */}
          <form id="settings-form" onSubmit={handleSubmit} className="space-y-6">
            
            {/* Wake Up Target */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <label className="text-white/80 font-medium font-mono flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-cyber-green" /> Wake Target
                </label>
                <span className="font-mono text-xs text-cyber-green font-bold">Base: +30 pts</span>
              </div>
              <input
                type="time"
                value={wakeTarget}
                onChange={(e) => setWakeTarget(e.target.value)}
                required
                className="w-full bg-[#16161A] border border-white/10 rounded-lg p-3 text-white font-mono focus:outline-none focus:border-cyber-blue"
              />
            </div>

            {/* Max Screen Limit */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <label className="text-white/80 font-medium font-mono flex items-center gap-1.5">
                  <Monitor className="h-4 w-4 text-cyber-blue" /> Max Screen Target
                </label>
                <span className="font-mono text-cyber-blue font-bold">{screenTarget} mins</span>
              </div>
              <input
                type="range"
                min="60"
                max="360"
                step="10"
                value={screenTarget}
                onChange={(e) => setScreenTarget(e.target.value)}
                className="w-full accent-cyber-blue"
              />
              <div className="flex justify-between text-[10px] text-white/40 font-mono">
                <span>60 min</span>
                <span>120 min (Default)</span>
                <span>360 min</span>
              </div>
            </div>

            {/* Production Allocations */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs text-white/60 font-mono flex items-center gap-1">
                  <Activity className="h-3.5 w-3.5 text-cyber-purple" /> Creator Target
                </label>
                <input
                  type="number"
                  min="0"
                  max="480"
                  value={morningTarget}
                  onChange={(e) => setMorningTarget(e.target.value)}
                  className="w-full bg-[#16161A] border border-white/10 rounded-lg p-2.5 text-white font-mono text-sm focus:outline-none focus:border-cyber-blue"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-white/60 font-mono flex items-center gap-1">
                  <Activity className="h-3.5 w-3.5 text-cyber-blue" /> SaaS Target
                </label>
                <input
                  type="number"
                  min="0"
                  max="480"
                  value={nightTarget}
                  onChange={(e) => setNightTarget(e.target.value)}
                  className="w-full bg-[#16161A] border border-white/10 rounded-lg p-2.5 text-white font-mono text-sm focus:outline-none focus:border-cyber-blue"
                />
              </div>
            </div>

            {/* Togglable Critic Tone */}
            <div className="space-y-3">
              <label className="text-sm text-white/80 font-medium font-mono flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-cyber-orange" /> AI Critic Personality
              </label>
              
              <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
                {["drill", "analytical", "empathetic"].map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => setActiveCritic(tone)}
                    className={`py-2.5 px-1.5 rounded-lg border uppercase font-bold cursor-pointer transition ${
                      activeCritic === tone 
                        ? 'border-cyber-blue text-cyber-blue bg-cyber-blue/10 shadow-lg shadow-cyber-blue-glow' 
                        : 'border-white/10 text-white/60 hover:text-white bg-white/5'
                    }`}
                  >
                    {tone === 'drill' ? 'Drill' : tone === 'analytical' ? 'Strategist' : 'Coach'}
                  </button>
                ))}
              </div>
            </div>

            {/* Checklist Builder */}
            <div className="space-y-3 pt-2">
              <div className="flex justify-between items-center border-b border-white/5 pb-2">
                <label className="text-sm text-white/80 font-medium font-mono">
                  Daily Habit Checklist
                </label>
                <button
                  type="button"
                  onClick={handleAddTask}
                  className="py-1 px-2.5 bg-cyber-blue/10 border border-cyber-blue/20 hover:bg-cyber-blue/20 text-cyber-blue font-mono font-bold text-[10px] uppercase rounded-lg cursor-pointer transition flex items-center gap-1"
                >
                  <Plus className="h-3 w-3" /> Add Habit
                </button>
              </div>

              <div className="space-y-3 max-h-[180px] overflow-y-auto pr-1">
                {checklistItems.length === 0 ? (
                  <div className="text-center py-4 text-white/30 text-xs font-mono">
                    No habit bonuses configured.
                  </div>
                ) : (
                  checklistItems.map((item) => (
                    <div key={item.id} className="flex gap-2 items-center bg-white/[0.02] border border-white/5 p-2 rounded-xl">
                      <input
                        type="text"
                        value={item.text}
                        onChange={(e) => handleTaskTextChange(item.id, e.target.value)}
                        placeholder="Habit description"
                        required
                        className="flex-2 bg-[#16161A] border border-white/5 rounded p-1.5 text-xs text-white focus:outline-none focus:border-cyber-blue"
                      />
                      
                      <div className="flex items-center gap-1.5 flex-1 min-w-[70px]">
                        <span className="text-[10px] text-white/40 font-mono">+</span>
                        <input
                          type="number"
                          min="1"
                          max="25"
                          value={item.score_bonus}
                          onChange={(e) => handleTaskBonusChange(item.id, e.target.value)}
                          placeholder="Bonus pts"
                          required
                          className="w-full bg-[#16161A] border border-white/5 rounded p-1.5 text-xs text-cyber-green font-mono focus:outline-none focus:border-cyber-blue"
                        />
                        <span className="text-[10px] text-cyber-green font-mono">pts</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveTask(item.id)}
                        className="p-1.5 text-white/40 hover:text-cyber-red hover:bg-white/5 rounded transition cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Backup & Restore Controls */}
            <div className="space-y-3 pt-4 border-t border-white/5">
              <label className="text-sm text-white/80 font-medium font-mono">
                Execution Ledger Backups
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleExport}
                  className="flex-1 py-2 px-3 bg-cyber-blue/10 border border-cyber-blue/20 hover:bg-cyber-blue/20 text-cyber-blue text-xs font-mono font-bold uppercase rounded-lg cursor-pointer transition flex items-center justify-center gap-1.5"
                >
                  <Download className="h-4 w-4" /> Export CSV
                </button>
                <label className="flex-1 py-2 px-3 bg-cyber-purple/10 border border-cyber-purple/20 hover:bg-cyber-purple/20 text-cyber-purple text-xs font-mono font-bold uppercase rounded-lg cursor-pointer transition flex items-center justify-center gap-1.5 text-center">
                  <Upload className="h-4 w-4" />
                  <span>{importing ? "Importing..." : "Import CSV"}</span>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleImport}
                    className="hidden"
                    disabled={importing}
                  />
                </label>
              </div>
              {importStatus && (
                <div className={`text-[10px] font-mono p-2 rounded border ${
                  importStatus.startsWith("Error") 
                    ? "bg-cyber-red/10 border-cyber-red/20 text-cyber-red" 
                    : "bg-cyber-green/10 border-cyber-green/20 text-cyber-green"
                }`}>
                  {importStatus}
                </div>
              )}
            </div>

            {error && (
              <div className="text-xs text-cyber-red bg-cyber-red/10 p-3 rounded-lg border border-cyber-red/20 font-mono">
                {error}
              </div>
            )}
          </form>
        </div>

        {/* Action Panel Footer */}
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
            form="settings-form"
            disabled={isSaving}
            className={`flex-2 py-3 px-4 rounded-lg font-extrabold transition flex items-center justify-center gap-2 cursor-pointer font-mono text-xs uppercase shadow-lg ${
              success
                ? 'bg-cyber-green text-[#0A0A0C] shadow-cyber-green-glow'
                : 'bg-cyber-blue text-[#0A0A0C] hover:bg-[#00D8E6] shadow-cyber-blue-glow'
            } disabled:opacity-50`}
          >
            {success ? (
              <>
                <Sparkles className="h-4.5 w-4.5 animate-spin" /> CONFIG LOCKED
              </>
            ) : (
              <>
                <Save className="h-4.5 w-4.5" /> {isSaving ? "SAVING..." : "LOCK CONFIG"}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
