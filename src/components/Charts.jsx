import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine
} from "recharts";

// Custom Tooltip component for cyberpunk style
const CustomTooltip = ({ active, payload, label, suffix = "" }) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass-panel p-3 border border-white/10 rounded-lg text-sm font-mono">
        <p className="text-white/40 mb-1">{label}</p>
        {payload.map((entry, idx) => (
          <p key={idx} style={{ color: entry.color }} className="font-semibold flex justify-between gap-4">
            <span>{entry.name}:</span>
            <span>{entry.value}{suffix}</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export const SprintTrajectoryChart = ({ data }) => {
  // Add a helper field to indicate baseline vs sprint
  const chartData = data.map((item, idx) => {
    // Determine baseline vs sprint. The seed data starts with 15 baseline days then 15 sprint days
    // Let's mark it for the tooltip or visual styling
    const phase = idx < 15 ? "Baseline" : "Sprint";
    return {
      ...item,
      phase,
      displayDate: new Date(item.Date).toLocaleDateString(undefined, { month: "short", day: "numeric" })
    };
  });

  return (
    <div className="w-full h-[320px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="scoreGlow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00FF66" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#00FF66" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
          <XAxis 
            dataKey="displayDate" 
            stroke="rgba(255,255,255,0.3)" 
            tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis 
            domain={[0, 100]}
            stroke="rgba(255,255,255,0.3)" 
            tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip suffix="%" />} />
          <ReferenceLine y={80} stroke="#FF9500" strokeDasharray="3 3" label={{ value: "Discipline Target (80%)", fill: "#FF9500", fontSize: 10, position: "top" }} />
          <Area 
            type="monotone" 
            dataKey="Discipline_Score" 
            name="Discipline Score"
            stroke="#00FF66" 
            strokeWidth={3}
            fillOpacity={1} 
            fill="url(#scoreGlow)" 
            activeDot={{ r: 6, strokeWidth: 0, fill: "#00FF66" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export const DopamineSplitterChart = ({ data }) => {
  const chartData = data.map(item => {
    const nonSocialScreen = Math.max(0, item.Screen_Time_Mins - item.Social_Media_Mins);
    return {
      ...item,
      "Social Media Mins": item.Social_Media_Mins,
      "Off-Social Mins": nonSocialScreen,
      displayDate: new Date(item.Date).toLocaleDateString(undefined, { month: "short", day: "numeric" })
    };
  });

  return (
    <div className="w-full h-[320px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
          <XAxis 
            dataKey="displayDate" 
            stroke="rgba(255,255,255,0.3)" 
            tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis 
            stroke="rgba(255,255,255,0.3)" 
            tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip suffix=" min" />} />
          <Legend 
            verticalAlign="top" 
            height={36} 
            iconType="circle"
            wrapperStyle={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "rgba(255,255,255,0.7)" }} 
          />
          {/* Stacked Bars: Social Media (Red Warning) + Off-Social Mins */}
          <Bar dataKey="Social Media Mins" stackId="screen" fill="#FF3B30" name="Social Media" radius={[0, 0, 0, 0]} />
          <Bar dataKey="Off-Social Mins" stackId="screen" fill="rgba(255,255,255,0.15)" name="Productive/Utility Screen" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export const ExecutionGrowthChart = ({ data }) => {
  const chartData = data.map(item => ({
    ...item,
    "YouTube Creator Chamber": item.Morning_Zone_Mins,
    "SaaS Core Engineering": item.Night_Zone_Mins,
    displayDate: new Date(item.Date).toLocaleDateString(undefined, { month: "short", day: "numeric" })
  }));

  return (
    <div className="w-full h-[320px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="creatorGlow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#9D4EDD" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#9D4EDD" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="saasGlow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00F0FF" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#00F0FF" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
          <XAxis 
            dataKey="displayDate" 
            stroke="rgba(255,255,255,0.3)" 
            tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis 
            stroke="rgba(255,255,255,0.3)" 
            tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip suffix=" min" />} />
          <Legend 
            verticalAlign="top" 
            height={36} 
            iconType="circle"
            wrapperStyle={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "rgba(255,255,255,0.7)" }} 
          />
          <Area 
            type="monotone" 
            dataKey="YouTube Creator Chamber" 
            stroke="#9D4EDD" 
            strokeWidth={2.5}
            fillOpacity={1} 
            fill="url(#creatorGlow)" 
          />
          <Area 
            type="monotone" 
            dataKey="SaaS Core Engineering" 
            stroke="#00F0FF" 
            strokeWidth={2.5}
            fillOpacity={1} 
            fill="url(#saasGlow)" 
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
