import React, { useState, useEffect } from "react";
import { 
  Flame, 
  Activity, 
  Monitor, 
  Award, 
  Clock, 
  Plus, 
  Calendar,
  Sparkles,
  Zap,
  TrendingUp,
  Settings,
  RefreshCw
} from "lucide-react";
import MetricCard from "./components/MetricCard";
import { 
  SprintTrajectoryChart, 
  DopamineSplitterChart, 
  ExecutionGrowthChart 
} from "./components/Charts";
import CriticFeed from "./components/CriticFeed";
import LoggingForm from "./components/LoggingForm";
import SettingsPanel from "./components/SettingsPanel";

export default function App() {
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isLogFormOpen, setIsLogFormOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [activeChartTab, setActiveChartTab] = useState("trajectory");
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Custom states from SQLite database
  const [settings, setSettings] = useState(null);
  const [streak, setStreak] = useState(0);

  // Fetch dashboard data from local FastAPI backend
  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await fetch("http://127.0.0.1:8000/api/dashboard");
      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }
      const data = await response.json();
      setDashboardData(data);
      setSettings(data.settings);
      setStreak(data.streak || 0);
    } catch (err) {
      console.error(err);
      setError("Failed to connect to execution engine. Ensure FastAPI backend is running on port 8000.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    
    // Digital clock interval
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleDataUpdate = (updatedData) => {
    setDashboardData(updatedData);
    if (updatedData.settings) setSettings(updatedData.settings);
    if (typeof updatedData.streak === "number") setStreak(updatedData.streak);
  };

  // Helper formatting functions
  const formatTime = (time) => {
    return time.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
  };

  const formatDate = (date) => {
    return date.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  };

  if (isLoading && !dashboardData) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-cyber-bg flex-col gap-4 font-mono">
        <RefreshCw className="h-10 w-10 text-cyber-blue animate-spin" />
        <span className="text-white/60 text-sm tracking-widest uppercase">INITIALIZING ENGINE SATELLITE...</span>
      </div>
    );
  }

  const metrics = dashboardData?.metrics || {
    latest_score: 0,
    wake_time: "--:--",
    screen_time: 0,
    production_mins: 0,
    status: "NO DATA LOGGED",
    status_type: "warning"
  };

  const history = dashboardData?.history || [];
  const critique = dashboardData?.critique || [];

  // Target targets from Settings
  const wakeTargetVal = settings?.wake_target || "04:30";
  const screenTargetVal = settings?.screen_target || 120;
  const morningTargetVal = settings?.morning_target || 180;
  const nightTargetVal = settings?.night_target || 60;
  const combinedTargetVal = Number(morningTargetVal) + Number(nightTargetVal);

  // Derived conditions using settings targets
  const isWakeHit = metrics.wake_time <= wakeTargetVal && metrics.wake_time !== "--:--";
  const isScreenHit = metrics.screen_time <= screenTargetVal;
  const isProductionHit = metrics.production_mins >= combinedTargetVal;
  const isScoreNominal = metrics.latest_score >= 80;

  // Render status badge pulsing style
  const getPulseBadgeClass = (type) => {
    if (type === "danger") return "pulse-badge-red bg-cyber-red/10 border-cyber-red/30";
    if (type === "warning") return "pulse-badge-orange bg-cyber-orange/10 border-cyber-orange/30";
    return "pulse-badge-green bg-cyber-green/10 border-cyber-green/30";
  };

  const renderAnalytics = () => {
    if (history.length === 0) {
      return (
        <div className="text-center font-mono text-white/30 text-sm">
          No historical logs available for analytics.
        </div>
      );
    }

    // Sort descending by date (latest first)
    const sorted = [...history].sort((a, b) => b.Date.localeCompare(a.Date));
    
    // Helper to get stats for past N days
    const getStats = (numDays) => {
      const subset = sorted.slice(0, numDays);
      if (subset.length === 0) return null;

      const sumScore = subset.reduce((acc, curr) => acc + curr.Discipline_Score, 0);
      const avgScore = Math.round((sumScore / subset.length) * 10) / 10;

      const sumScreen = subset.reduce((acc, curr) => acc + curr.Screen_Time_Mins, 0);
      const avgScreen = Math.round(sumScreen / subset.length);

      const sumProd = subset.reduce((acc, curr) => acc + (curr.Morning_Zone_Mins + curr.Night_Zone_Mins), 0);
      const avgProd = Math.round(sumProd / subset.length);

      // Average wake time: convert HH:MM to minutes since midnight, average, convert back
      const wakeMins = subset.map(entry => {
        if (!entry.Wake_Time || entry.Wake_Time === "--:--") return 480; // Default fallback to 8:00
        const parts = entry.Wake_Time.split(":");
        if (parts.length < 2) return 480;
        const [h, m] = parts.map(Number);
        return (isNaN(h) || isNaN(m)) ? 480 : h * 60 + m;
      });
      const avgWakeMins = Math.round(wakeMins.reduce((acc, curr) => acc + curr, 0) / subset.length);
      const avgWakeH = String(Math.floor(avgWakeMins / 60)).padStart(2, '0');
      const avgWakeM = String(avgWakeMins % 60).padStart(2, '0');
      const avgWakeStr = `${avgWakeH}:${avgWakeM}`;

      // Violations count
      let lateWakeups = 0;
      let screenExceeded = 0;
      let socialUsed = 0;
      let prodDeficit = 0;

      subset.forEach(entry => {
        if (entry.Wake_Time > wakeTargetVal) lateWakeups++;
        if (entry.Screen_Time_Mins > screenTargetVal) screenExceeded++;
        if (entry.Social_Media_Mins > 0) socialUsed++;
        if ((entry.Morning_Zone_Mins + entry.Night_Zone_Mins) < combinedTargetVal) prodDeficit++;
      });

      return {
        avgScore,
        avgScreen,
        avgProd,
        avgWakeStr,
        lateWakeups,
        screenExceeded,
        socialUsed,
        prodDeficit,
        count: subset.length
      };
    };

    const stats7 = getStats(7);
    const stats30 = getStats(30);

    const scores = history.map(h => h.Discipline_Score);
    const maxScore = Math.max(...scores);
    const minScore = Math.min(...scores);

    return (
      <div className="w-full text-white font-mono space-y-6 py-2">
        {/* Metric Cards Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div className="bg-[#121216]/50 border border-white/5 rounded-xl p-3">
            <div className="text-[10px] text-white/40 uppercase">7D Avg Score</div>
            <div className="text-xl font-bold text-cyber-green mt-1">{stats7?.avgScore || 0}%</div>
            <div className="text-[9px] text-white/30 mt-0.5">30D: {stats30?.avgScore || 0}%</div>
          </div>
          <div className="bg-[#121216]/50 border border-white/5 rounded-xl p-3">
            <div className="text-[10px] text-white/40 uppercase">7D Avg Wake</div>
            <div className="text-xl font-bold text-cyber-blue mt-1">{stats7?.avgWakeStr || "--:--"}</div>
            <div className="text-[9px] text-white/30 mt-0.5">30D: {stats30?.avgWakeStr || "--:--"}</div>
          </div>
          <div className="bg-[#121216]/50 border border-white/5 rounded-xl p-3">
            <div className="text-[10px] text-white/40 uppercase">7D Avg Screen</div>
            <div className="text-xl font-bold text-cyber-orange mt-1">{stats7?.avgScreen || 0}m</div>
            <div className="text-[9px] text-white/30 mt-0.5">30D: {stats30?.avgScreen || 0}m</div>
          </div>
          <div className="bg-[#121216]/50 border border-white/5 rounded-xl p-3">
            <div className="text-[10px] text-white/40 uppercase">7D Avg Focus</div>
            <div className="text-xl font-bold text-cyber-purple mt-1">{stats7?.avgProd || 0}m</div>
            <div className="text-[9px] text-white/30 mt-0.5">30D: {stats30?.avgProd || 0}m</div>
          </div>
        </div>

        {/* Violations and Records Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Violations Counter */}
          <div className="bg-[#121216]/50 border border-white/5 rounded-xl p-4 space-y-3">
            <div className="text-xs font-bold text-white/70 uppercase border-b border-white/5 pb-2">
              Deficit Violations (Past 30 Days)
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-white/50">Late Wake-ups (&gt;{wakeTargetVal}):</span>
                <span className={stats30?.lateWakeups > 0 ? "text-cyber-red font-bold" : "text-cyber-green"}>
                  {stats30?.lateWakeups || 0} days
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">Screen Overruns (&gt;{screenTargetVal}m):</span>
                <span className={stats30?.screenExceeded > 0 ? "text-cyber-red font-bold" : "text-cyber-green"}>
                  {stats30?.screenExceeded || 0} days
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">Social Media Scrolling (Fail):</span>
                <span className={stats30?.socialUsed > 0 ? "text-cyber-red font-bold" : "text-cyber-green"}>
                  {stats30?.socialUsed || 0} days
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">Focus Deficits (&lt;{combinedTargetVal}m):</span>
                <span className={stats30?.prodDeficit > 0 ? "text-cyber-red font-bold" : "text-cyber-green"}>
                  {stats30?.prodDeficit || 0} days
                </span>
              </div>
            </div>
          </div>

          {/* Historical Record Highs/Lows */}
          <div className="bg-[#121216]/50 border border-white/5 rounded-xl p-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="text-xs font-bold text-white/70 uppercase border-b border-white/5 pb-2">
                All-Time Records
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-white/50">Highest Discipline Score:</span>
                  <span className="text-cyber-green font-extrabold">{maxScore}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/50">Lowest Discipline Score:</span>
                  <span className="text-cyber-red font-extrabold">{minScore}%</span>
                </div>
              </div>
            </div>
            <div className="text-[9px] text-white/30 uppercase tracking-widest pt-4 mt-auto border-t border-white/5">
              Aggregated across {history.length} logged ledger entries
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen pb-16 px-4 md:px-8 max-w-7xl mx-auto flex flex-col justify-between hud-grid-background">
      
      {/* Top Navigation / Status Header */}
      <header className="py-6 border-b border-white/5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-3 w-3 rounded-full bg-cyber-blue shadow-lg shadow-cyber-blue-glow animate-pulse"></div>
            <h1 className="text-2xl font-extrabold tracking-wider text-white uppercase font-mono">
              <span className="cyber-animated-title">PEAK 25</span> <span className="text-white/30 font-light">//</span> COMMAND CENTER
            </h1>
          </div>
          <p className="text-xs text-white/40 font-mono mt-1 uppercase tracking-widest">
            Hyper-Growth Sprint Dashboard for Harry (YouTube & SaaS)
          </p>
        </div>

        {/* System Time and Pulsating Badge */}
        <div className="flex flex-wrap items-center gap-3 md:self-end">
          
          {/* Streak Flame Badge */}
          {streak > 0 && (
            <div className="py-2 px-4 rounded-xl border border-cyber-orange/30 bg-cyber-orange/10 font-bold text-xs tracking-widest font-mono flex items-center gap-2 text-cyber-orange pulse-badge-orange shadow-lg shadow-cyber-orange-glow">
              <Flame className="h-4 w-4 fill-current animate-pulse" />
              {streak} DAY STREAK
            </div>
          )}

          {/* Digital Clock */}
          <div className="glass-panel py-2 px-4 rounded-xl border border-white/5 font-mono text-right hidden sm:block">
            <div className="text-white font-bold text-sm tracking-wider">{formatTime(currentTime)}</div>
            <div className="text-[10px] text-white/40">{formatDate(currentTime)}</div>
          </div>

          {/* Core Sprint Pulse Status */}
          <div className={`py-2 px-4 rounded-xl border font-bold text-xs tracking-widest font-mono flex items-center gap-2 ${getPulseBadgeClass(metrics.status_type)}`}>
            <span className="h-2 w-2 rounded-full bg-current animate-ping"></span>
            {metrics.status}
          </div>
          
          {/* Configure Targets Button */}
          <button 
            onClick={() => setIsSettingsOpen(true)}
            title="Configure Targets"
            className="p-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition text-white/70 hover:text-white cursor-pointer"
          >
            <Settings className="h-4 w-4" />
          </button>

          {/* Sync Button */}
          <button 
            onClick={fetchDashboardData}
            title="Refresh Data"
            className="p-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition text-white/70 hover:text-white cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </header>

      {error && (
        <div className="mb-8 p-4 bg-cyber-red/10 border border-cyber-red/20 text-cyber-red rounded-xl font-mono text-sm flex justify-between items-center">
          <span>{error}</span>
          <button onClick={fetchDashboardData} className="underline hover:text-white cursor-pointer">Retry Connection</button>
        </div>
      )}

      {/* Main Grid Layout */}
      <main className="space-y-8 flex-1">
        
        {/* KPI Grid Section */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard 
            title="Discipline Index"
            value={`${metrics.latest_score}%`}
            targetText=">= 80.0%"
            icon={Award}
            glowColor={isScoreNominal ? "green" : "red"}
            statusText={isScoreNominal ? "NOMINAL" : "DEFICIT"}
            isTargetHit={isScoreNominal}
          />
          <MetricCard 
            title="Wake-Up Time"
            value={metrics.wake_time}
            targetText={`<= ${wakeTargetVal} AM`}
            icon={Clock}
            glowColor={isWakeHit ? "green" : "red"}
            statusText={isWakeHit ? "ON TIME" : "LATE"}
            isTargetHit={isWakeHit}
          />
          <MetricCard 
            title="Total Screen Time"
            value={`${metrics.screen_time} mins`}
            targetText={`<= ${screenTargetVal} mins`}
            icon={Monitor}
            glowColor={isScreenHit ? "green" : "orange"}
            statusText={isScreenHit ? "LOCKED" : "LEAK"}
            isTargetHit={isScreenHit}
          />
          <MetricCard 
            title="Combined Production"
            value={`${metrics.production_mins} mins`}
            targetText={`>= ${combinedTargetVal} mins`}
            icon={Activity}
            glowColor={isProductionHit ? "green" : "red"}
            statusText={isProductionHit ? "COMPLETED" : "DEFICIT"}
            isTargetHit={isProductionHit}
          />
        </section>

        {/* Charts & Interactive Modules Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Visualizations Panel (2/3 width) */}
          <section className="lg:col-span-2 glass-panel rounded-2xl p-6 border border-white/5 flex flex-col justify-between tech-borders">
            <div className="tech-corner-bottom"></div>
            <div>
              {/* Chart Panel Tabs Header */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-white/5 pb-4 mb-6 gap-3">
                <div>
                  <h3 className="text-sm font-bold tracking-wider uppercase text-white font-mono flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-cyber-blue" />
                    EXECUTION VISUALIZATIONS
                  </h3>
                  <p className="text-xs text-white/40 font-mono mt-0.5">Toggle trajectory and focus vectors</p>
                </div>
                
                {/* Tabs */}
                <div className="flex bg-[#16161A] p-1 rounded-xl border border-white/5 text-xs font-mono">
                  <button 
                    onClick={() => setActiveChartTab("trajectory")}
                    className={`py-1.5 px-3 rounded-lg font-semibold transition cursor-pointer ${
                      activeChartTab === "trajectory" 
                        ? 'bg-cyber-blue text-[#0A0A0C]' 
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    TRAJECTORY
                  </button>
                  <button 
                    onClick={() => setActiveChartTab("dopamine")}
                    className={`py-1.5 px-3 rounded-lg font-semibold transition cursor-pointer ${
                      activeChartTab === "dopamine" 
                        ? 'bg-cyber-blue text-[#0A0A0C]' 
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    DOPAMINE SPLITTER
                  </button>
                  <button 
                    onClick={() => setActiveChartTab("duality")}
                    className={`py-1.5 px-3 rounded-lg font-semibold transition cursor-pointer ${
                      activeChartTab === "duality" 
                        ? 'bg-cyber-blue text-[#0A0A0C]' 
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    EXECUTION DUALITY
                  </button>
                  <button 
                    onClick={() => setActiveChartTab("analytics")}
                    className={`py-1.5 px-3 rounded-lg font-semibold transition cursor-pointer ${
                      activeChartTab === "analytics" 
                        ? 'bg-cyber-blue text-[#0A0A0C]' 
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    ANALYTICS
                  </button>
                </div>
              </div>

              {/* Responsive Chart / Analytics Container */}
              <div className="min-h-[320px] flex items-center justify-center">
                {history.length === 0 ? (
                  <div className="text-center font-mono text-white/30 text-sm">
                    No historical logs available.
                  </div>
                ) : (
                  <>
                    {activeChartTab === "trajectory" && <SprintTrajectoryChart data={history} />}
                    {activeChartTab === "dopamine" && <DopamineSplitterChart data={history} />}
                    {activeChartTab === "duality" && <ExecutionGrowthChart data={history} />}
                    {activeChartTab === "analytics" && renderAnalytics()}
                  </>
                )}
              </div>
            </div>
            
            {/* Chart Footer Indicator */}
            <div className="border-t border-white/5 pt-4 mt-6 text-[10px] text-white/30 font-mono flex flex-wrap justify-between gap-2">
              <div>ACTIVE TRACKING: PAST 30 DAYS PERFORMANCE AUDIT</div>
              <div>SWIPE/HOVER FOR INDIVIDUAL DATAPOINTS</div>
            </div>
          </section>

          {/* Critic Feed & Action Panel (1/3 width) */}
          <section className="space-y-8">
            
            {/* AI Executive Critic Feed */}
            <CriticFeed 
              critique={critique} 
              latestScore={metrics.latest_score} 
              activeCritic={settings?.active_critic || "drill"} 
            />

            {/* Quick Action Logging CTA Card */}
            <div className="glass-panel rounded-2xl p-6 border border-cyber-blue/20 relative overflow-hidden group">
              {/* Corner tech accent line */}
              <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-cyber-blue"></div>
              <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-cyber-blue"></div>
              <div className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-cyber-blue"></div>
              <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-cyber-blue"></div>

              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Flame className="h-5 w-5 text-cyber-orange" />
                  <span className="text-sm font-bold font-mono tracking-widest text-white/90 uppercase">
                    COMMENCE DAILY LOG
                  </span>
                </div>
                <Zap className="h-4.5 w-4.5 text-cyber-blue animate-pulse" />
              </div>
              <p className="text-xs text-white/50 leading-relaxed font-mono mb-5">
                Lock in your wake time, digital boundaries, and production allocations. Let the Critic score your discipline vector.
              </p>
              
              <button 
                onClick={() => setIsLogFormOpen(true)}
                className="w-full py-3 px-4 rounded-xl bg-cyber-blue text-[#0A0A0C] font-extrabold text-sm tracking-wider uppercase hover:bg-[#00D8E6] transition duration-200 cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-cyber-blue-glow font-mono"
              >
                <Plus className="h-5 w-5" />
                RECORD EXECUTION
              </button>
            </div>
          </section>
        </div>

        {/* Detailed History Table Logs */}
        <section className="glass-panel rounded-2xl p-6 border border-white/5 tech-borders">
          <div className="tech-corner-bottom"></div>
          <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-6">
            <div>
              <h3 className="text-sm font-bold tracking-wider uppercase text-white font-mono flex items-center gap-2">
                <Calendar className="h-4 w-4 text-cyber-purple" />
                EXECUTION LOG AUDIT TRAIL
              </h3>
              <p className="text-xs text-white/40 font-mono mt-0.5">Historical verification ledger of all daily performance parameters</p>
            </div>
            <span className="text-[10px] text-white/30 font-mono hidden sm:inline">
              TOTAL RECORDED ENTRIES: {history.length} DAYS
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-white/40 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Wake-Up Time</th>
                  <th className="py-3 px-4 text-right">Screen (Total)</th>
                  <th className="py-3 px-4 text-right">Social Media</th>
                  <th className="py-3 px-4 text-right">Creator Chamber</th>
                  <th className="py-3 px-4 text-right">SaaS Engineering</th>
                  <th className="py-3 px-4 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {history.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-white/30">
                      No logs in database. Run a "Record Execution" to write historical entries.
                    </td>
                  </tr>
                ) : (
                  // Show last 7 rows in reverse chronological order for auditing
                  [...history].reverse().slice(0, 8).map((row, idx) => {
                    const wakeTimeScore = row.Wake_Time <= wakeTargetVal;
                    const screenScore = row.Screen_Time_Mins <= screenTargetVal;
                    const socialScore = row.Social_Media_Mins === 0;
                    
                    return (
                      <tr key={idx} className="hover:bg-white/[0.02] transition">
                        <td className="py-3.5 px-4 font-semibold text-white/80">{row.Date}</td>
                        <td className={`py-3.5 px-4 font-bold ${wakeTimeScore ? 'text-cyber-green' : 'text-cyber-red'}`}>
                          {row.Wake_Time}
                        </td>
                        <td className={`py-3.5 px-4 text-right ${screenScore ? 'text-white/80' : 'text-cyber-orange'}`}>
                          {row.Screen_Time_Mins} mins
                        </td>
                        <td className={`py-3.5 px-4 text-right font-bold ${socialScore ? 'text-cyber-green' : 'text-cyber-red'}`}>
                          {row.Social_Media_Mins} mins
                        </td>
                        <td className="py-3.5 px-4 text-right text-cyber-purple">{row.Morning_Zone_Mins} mins</td>
                        <td className="py-3.5 px-4 text-right text-cyber-blue">{row.Night_Zone_Mins} mins</td>
                        <td className="py-3.5 px-4 text-right">
                          <span className={`px-2 py-0.5 rounded font-extrabold ${
                            row.Discipline_Score >= 80 
                              ? 'bg-cyber-green/10 text-cyber-green border border-cyber-green/20' 
                              : 'bg-cyber-red/10 text-cyber-red border border-cyber-red/20'
                          }`}>
                            {row.Discipline_Score}%
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

      </main>

      {/* Floating Logging Form Drawer */}
      <LoggingForm 
        isOpen={isLogFormOpen}
        onClose={() => setIsLogFormOpen(false)}
        currentSettings={settings}
        onSubmitSuccess={handleDataUpdate}
        history={history}
      />

      {/* Dynamic Target Settings Drawer */}
      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currentSettings={settings}
        onSettingsSaved={handleDataUpdate}
      />

      {/* Footer */}
      <footer className="mt-16 pt-6 border-t border-white/5 text-center font-mono text-[10px] text-white/20 uppercase tracking-widest">
        PEAK 25 COMMAND CENTER © 2026 // HARSHIT HYPER-GROWTH SPRINT PROTOCOL // RUNNING AT ALL TIMES
      </footer>
    </div>
  );
}
