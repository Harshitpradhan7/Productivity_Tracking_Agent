import os
import io
import csv
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from datetime import datetime
import database
import engine

app = FastAPI(title="Peak 25 Executive Agent Backend")

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In development, allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Database on startup
database.init_db()

class DailyMetricsInput(BaseModel):
    date: str = None
    wake_time: str
    screen_time: int
    social_time: int
    morning_mins: int
    night_mins: int
    tasks_completed: list = []

class SettingsInput(BaseModel):
    wake_target: str
    screen_target: int
    morning_target: int
    night_target: int
    active_critic: str
    checklist_items: list

def generate_critic_feedback(latest_data: dict, settings: dict) -> list:
    """Generates personalized critiques adapting to the active critic personality."""
    personality = settings.get("active_critic", "drill")
    
    score = latest_data.get("Discipline_Score", 0)
    wake_time = latest_data.get("Wake_Time", "08:00")
    screen_time = latest_data.get("Screen_Time_Mins", 0)
    social_time = latest_data.get("Social_Media_Mins", 0)
    morning_mins = latest_data.get("Morning_Zone_Mins", 0)
    night_mins = latest_data.get("Night_Zone_Mins", 0)
    prod_mins = morning_mins + night_mins
    
    wake_target = settings.get("wake_target", "04:30")
    screen_target = settings.get("screen_target", 120)
    morning_target = settings.get("morning_target", 180)
    night_target = settings.get("night_target", 60)
    target_prod = morning_target + night_target
    
    critique = []
    
    # ------------------ PERSONALITY: DRILL SERGEANT ------------------
    if personality == "drill":
        if wake_time > wake_target:
            critique.append(
                f"WAKE TIME FAIL: Logged {wake_time} (Target: <= {wake_target}). You slept in and lost the morning's golden hours. Zero excuses."
            )
        if social_time > 0:
            critique.append(
                f"DOPAMINE LEAK: Logged {social_time} mins of social media. Social scrolling during a sprint is a complete discipline failure. Reclaim your focus."
            )
        elif screen_time > screen_target:
            critique.append(
                f"SCREEN OVERRUN: Logged {screen_time} mins vs {screen_target} limit. Digital consumption is chewing up your SaaS building capability."
            )
        if prod_mins < target_prod:
            deficit = target_prod - prod_mins
            critique.append(
                f"PRODUCTION DEFICIT: Logged {prod_mins} mins vs {target_prod} target (Deficit: -{deficit} mins). The sprint requires focus. Hustle harder."
            )
        if not critique and score >= 100:
            critique.append(
                "EXEMPLARY DRILL: 100% Score. Creator Chamber locked. SaaS Engineering completed. Do it again tomorrow. Dismissed."
            )
            
    # ------------------ PERSONALITY: ANALYTICAL STRATEGIST ------------------
    elif personality == "analytical":
        if wake_time > wake_target:
            critique.append(
                f"WAKE-UP EFFICIENCY DEFICIT: Logged wake time at {wake_time} vs target {wake_target}. Late wake directly curtails creative performance bandwidth."
            )
        if social_time > 0:
            critique.append(
                f"DOPAMINE LEAK IDENTIFIED: Social media consumption ({social_time} mins) introduces major cognitive context-switching overhead. Recommendation: hard block."
            )
        elif screen_time > screen_target:
            excess = screen_time - screen_target
            critique.append(
                f"SCREEN LIMIT OVERRUN: Logged {screen_time} mins ({excess} mins excess). This digital overhead correlates with decreased deep work blocks."
            )
        if prod_mins < target_prod:
            deficit = target_prod - prod_mins
            efficiency = round((prod_mins / target_prod) * 100, 1) if target_prod > 0 else 100
            critique.append(
                f"PRODUCTION SLIPPAGE: Deep-work output at {efficiency}% of target. Deficit: -{deficit} mins. Focus ratio is sub-optimal."
            )
        if not critique and score >= 100:
            critique.append(
                "SYSTEM METRICS PERFECT: Discipline index operating at maximum parameters. Production and digital boundaries fully optimal."
            )
            
    # ------------------ PERSONALITY: EMPATHETIC COACH ------------------
    else: # empathetic
        if wake_time > wake_target:
            critique.append(
                f"WAKE-UP SUPPORT: You woke at {wake_time} today. It's a bit later than target, but don't get discouraged. Get some light and reset for tomorrow."
            )
        if social_time > 0:
            critique.append(
                f"DIGITAL BOUNDARIES: Logged {social_time} mins of social media. Remember, these apps are designed to steal your time. Put the phone in another room."
            )
        elif screen_time > screen_target:
            critique.append(
                f"SCREEN TIME NOTE: Logged {screen_time} mins. Be kind to your eyes and cognitive focus. Let's aim to step away from screens earlier tonight."
            )
        if prod_mins < target_prod:
            critique.append(
                f"BUILDING PACE: Logged {prod_mins} mins of focus. Progress is incremental—even a small block count towards the goal. Just take it step by step."
            )
        if not critique and score >= 100:
            critique.append(
                "INSPIRATIONAL RUN: Outstanding balance today! Woke up early, kept digital boundaries tight, and hit targets. Proud of this execution!"
            )
            
    if not critique:
        critique.append("Discipline score is sub-optimal. Ensure all digital limits and wake targets are hit perfectly.")
        
    return critique

@app.get("/api/dashboard")
def get_dashboard_data():
    try:
        raw_history = database.get_all_ledger()
        settings = database.get_settings()
        
        # Map history to match key expectations in React frontend (Capitalized CSV format)
        history_mapped = []
        for entry in raw_history:
            history_mapped.append({
                "Date": entry["date"],
                "Wake_Time": entry["wake_time"],
                "Screen_Time_Mins": entry["screen_time_mins"],
                "Social_Media_Mins": entry["social_media_mins"],
                "Morning_Zone_Mins": entry["morning_zone_mins"],
                "Night_Zone_Mins": entry["night_zone_mins"],
                "Discipline_Score": entry["discipline_score"],
                "Tasks_Completed": entry["tasks_completed"]
            })
            
        if not history_mapped:
            return {
                "metrics": {
                    "latest_score": 0,
                    "wake_time": "--:--",
                    "screen_time": 0,
                    "production_mins": 0,
                    "status": "NO DATA LOGGED",
                    "status_type": "warning"
                },
                "history": [],
                "critique": ["No execution metrics logged yet. Start the sprint by logging your day."],
                "settings": settings,
                "streak": 0
            }
            
        latest = history_mapped[-1]
        latest_score = latest["Discipline_Score"]
        latest_wake = latest["Wake_Time"]
        latest_screen = latest["Screen_Time_Mins"]
        latest_social = latest["Social_Media_Mins"]
        latest_morning = latest["Morning_Zone_Mins"]
        latest_night = latest["Night_Zone_Mins"]
        latest_prod = latest_morning + latest_night
        
        # Calculate current streak
        streak = engine.calculate_streak(history_mapped)
        
        # Determine Status Badge
        if latest_social > 0 or latest_screen > (settings.get("screen_target", 120) * 2):
            status = "DISTRACTION LEAK DETECTED"
            status_type = "danger"
        elif latest_score >= 85:
            status = "CREATOR ENGINE RUNNING"
            status_type = "success"
        else:
            status = "SPLATTERED EFFORT"
            status_type = "warning"
            
        critique = generate_critic_feedback(latest, settings)
        
        return {
            "metrics": {
                "latest_score": latest_score,
                "wake_time": latest_wake,
                "screen_time": latest_screen,
                "production_mins": latest_prod,
                "status": status,
                "status_type": status_type
            },
            "history": history_mapped,
            "critique": critique,
            "settings": settings,
            "streak": streak
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/log")
def log_metrics(data: DailyMetricsInput):
    try:
        res = engine.log_daily_metrics(
            wake_time=data.wake_time,
            screen_time=data.screen_time,
            social_time=data.social_time,
            morning_mins=data.morning_mins,
            night_mins=data.night_mins,
            tasks_completed=data.tasks_completed,
            date=data.date
        )
        
        dashboard = get_dashboard_data()
        return {
            "status": "SUCCESS",
            "message": res["message"],
            "dashboard": dashboard
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/export")
def export_ledger():
    try:
        raw_history = database.get_all_ledger()
        
        output = io.StringIO()
        writer = csv.writer(output)
        
        # Header
        writer.writerow([
            "Date", "Wake_Time", "Screen_Time_Mins", 
            "Social_Media_Mins", "Morning_Zone_Mins", "Night_Zone_Mins", 
            "Discipline_Score", "Tasks_Completed"
        ])
        
        import json
        for entry in raw_history:
            tasks_str = json.dumps(entry["tasks_completed"])
            writer.writerow([
                entry["date"],
                entry["wake_time"],
                entry["screen_time_mins"],
                entry["social_media_mins"],
                entry["morning_zone_mins"],
                entry["night_zone_mins"],
                entry["discipline_score"],
                tasks_str
            ])
            
        output.seek(0)
        return StreamingResponse(
            io.BytesIO(output.getvalue().encode("utf-8")),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=executive_agent_ledger.csv"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/import")
async def import_ledger(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        decoded = contents.decode("utf-8").splitlines()
        reader = csv.DictReader(decoded)
        
        headers = set(reader.fieldnames or [])
        required_headers = {"Date", "Wake_Time", "Screen_Time_Mins", "Social_Media_Mins", "Morning_Zone_Mins", "Night_Zone_Mins"}
        
        # Case insensitive mapping check
        headers_lower = {h.lower() for h in headers}
        required_headers_lower = {h.lower() for h in required_headers}
        if not required_headers_lower.issubset(headers_lower):
            raise HTTPException(status_code=400, detail="Invalid CSV format. Missing required columns.")
            
        import json
        imported_count = 0
        for row in reader:
            def get_val(key):
                for k, v in row.items():
                    if k.lower() == key.lower():
                        return v
                return None
                
            date_raw = get_val("Date")
            wake_time = get_val("Wake_Time")
            screen_time_str = get_val("Screen_Time_Mins")
            social_time_str = get_val("Social_Media_Mins")
            morning_mins_str = get_val("Morning_Zone_Mins")
            night_mins_str = get_val("Night_Zone_Mins")
            tasks_completed_str = get_val("Tasks_Completed")
            
            if not date_raw or not wake_time:
                continue
                
            # Standardize date
            try:
                for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%d/%m/%Y", "%Y/%m/%d"):
                    try:
                        parsed_date = datetime.strptime(date_raw.strip(), fmt)
                        date_str = parsed_date.strftime("%Y-%m-%d")
                        break
                    except ValueError:
                        continue
                else:
                    date_str = date_raw.strip()
            except Exception:
                date_str = date_raw.strip()
                
            screen_time = int(screen_time_str) if screen_time_str else 0
            social_time = int(social_time_str) if social_time_str else 0
            morning_mins = int(morning_mins_str) if morning_mins_str else 0
            night_mins = int(night_mins_str) if night_mins_str else 0
            
            try:
                tasks_completed = json.loads(tasks_completed_str) if tasks_completed_str else []
                if not isinstance(tasks_completed, list):
                    tasks_completed = []
            except Exception:
                tasks_completed = []
                
            engine.log_daily_metrics(
                wake_time=wake_time,
                screen_time=screen_time,
                social_time=social_time,
                morning_mins=morning_mins,
                night_mins=night_mins,
                tasks_completed=tasks_completed,
                date=date_str
            )
            imported_count += 1
            
        dashboard = get_dashboard_data()
        return {
            "status": "SUCCESS",
            "message": f"Successfully imported {imported_count} records.",
            "dashboard": dashboard
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/settings")
def update_settings(data: SettingsInput):
    try:
        updated = database.update_settings(
            wake_target=data.wake_target,
            screen_target=data.screen_target,
            morning_target=data.morning_target,
            night_target=data.night_target,
            active_critic=data.active_critic,
            checklist_items=data.checklist_items
        )
        
        dashboard = get_dashboard_data()
        return {
            "status": "SUCCESS",
            "settings": updated,
            "dashboard": dashboard
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
