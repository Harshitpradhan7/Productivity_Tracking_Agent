import os
from datetime import datetime, timedelta
import database

def init_database():
    """Initializes the SQLite database."""
    database.init_db()
    return "Database connected and initialized."

def calculate_streak(history: list) -> int:
    """
    Calculates current consecutive streak of days with score >= 80%.
    history: list of dicts with keys 'Date' and 'Discipline_Score' sorted by Date ASC.
    """
    if not history:
        return 0
        
    # Sort history descending (latest first)
    sorted_history = sorted(history, key=lambda x: x["Date"], reverse=True)
    
    today_str = datetime.now().strftime("%Y-%m-%d")
    yesterday_str = (datetime.now() - timedelta(days=1)).strftime("%Y-%m-%d")
    
    latest_date = sorted_history[0]["Date"]
    
    # If the last entry is older than yesterday, the streak is dead
    if latest_date not in (today_str, yesterday_str):
        return 0
        
    streak = 0
    # Track expected date starting from the latest entry's date
    expected_date = datetime.strptime(latest_date, "%Y-%m-%d")
    
    for entry in sorted_history:
        entry_date_str = entry["Date"]
        entry_date = datetime.strptime(entry_date_str, "%Y-%m-%d")
        
        # If there is a gap in dates, the streak is broken
        if entry_date != expected_date:
            break
            
        # If score is below 80, the streak is broken
        if entry["Discipline_Score"] < 80:
            break
            
        streak += 1
        expected_date = expected_date - timedelta(days=1)
        
    return streak

def log_daily_metrics(wake_time: str, screen_time: int, social_time: int, morning_mins: int, night_mins: int, tasks_completed: list = None, date: str = None) -> dict:
    """
    Parses daily input and calculates a strict performance score against dynamic targets.
    """
    if tasks_completed is None:
        tasks_completed = []
        
    init_database()
    
    # Load settings/targets from database
    settings = database.get_settings()
    wake_target = settings["wake_target"]
    screen_target = settings["screen_target"]
    morning_target = settings["morning_target"]
    night_target = settings["night_target"]
    checklist_items = settings["checklist_items"]
    
    # 1. Wake Time Score (Binary: 1.0 if on time, 0.0 if late)
    wake_score = 1.0 if wake_time <= wake_target else 0.0
    
    # 2. Digital Control Score (Scale based on restrictions)
    if social_time > 0:
        digital_score = 0.0  # Social media automatically fails digital score
    elif screen_time <= screen_target:
        digital_score = 1.0
    elif screen_time <= screen_target * 2:
        digital_score = 0.5
    else:
        digital_score = 0.0
        
    # 3. Execution Production Score
    target_prod_mins = morning_target + night_target
    actual_prod_mins = morning_mins + night_mins
    if target_prod_mins > 0:
        prod_score = min(actual_prod_mins / target_prod_mins, 1.0)
    else:
        prod_score = 1.0
    
    # Calculate Total Discipline Percentage (Base)
    base_score = ((wake_score * 0.3) + (digital_score * 0.3) + (prod_score * 0.4)) * 100
    
    # Penalties (Deductions)
    social_penalty = social_time * 1.0
    screen_excess = max(0, screen_time - screen_target)
    screen_penalty = screen_excess * 0.2
    
    # Checklist Daily Habits Bonus
    checklist_bonus = 0.0
    for item in checklist_items:
        if item["id"] in tasks_completed:
            checklist_bonus += item["score_bonus"]
            
    discipline_score = round(base_score - social_penalty - screen_penalty + checklist_bonus, 2)
    
    if not date:
        date = datetime.now().strftime("%Y-%m-%d")
    
    # Write to SQLite
    database.upsert_ledger_entry(
        date=date,
        wake_time=wake_time,
        screen_time_mins=screen_time,
        social_media_mins=social_time,
        morning_zone_mins=morning_mins,
        night_zone_mins=night_mins,
        discipline_score=discipline_score,
        tasks_completed=tasks_completed
    )
    
    return {
        "status": "SUCCESS",
        "date": date,
        "score": discipline_score,
        "message": f"Day logged. Discipline Score: {discipline_score}%"
    }

if __name__ == "__main__":
    init_database()
    print("Engine module loaded successfully.")
