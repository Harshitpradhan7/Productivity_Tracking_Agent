import os
import sqlite3
import json

DB_FILE = os.path.join(os.path.dirname(__file__), "executive_agent.db")

def get_db_connection():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Initializes the SQLite database tables and seeds default settings if empty."""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # 1. Create Ledger Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS ledger (
            date TEXT PRIMARY KEY,
            wake_time TEXT,
            screen_time_mins INTEGER,
            social_media_mins INTEGER,
            morning_zone_mins INTEGER,
            night_zone_mins INTEGER,
            discipline_score REAL,
            tasks_completed TEXT  -- JSON string list of checklist task IDs, e.g. '["c1", "c2"]'
        )
    """)
    
    # 2. Create Settings Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS settings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            wake_target TEXT,
            screen_target INTEGER,
            morning_target INTEGER,
            night_target INTEGER,
            active_critic TEXT,
            checklist_items TEXT  -- JSON string of list of tasks, e.g. '[{"id":"c1","text":"YouTube Video","score_bonus":5}]'
        )
    """)
    
    # Seed default settings if empty
    cursor.execute("SELECT COUNT(*) FROM settings")
    if cursor.fetchone()[0] == 0:
        default_checklist = [
            {"id": "youtube_video", "text": "Record/Publish YouTube Video", "score_bonus": 5.0},
            {"id": "saas_commit", "text": "Commit SaaS Code to GitHub", "score_bonus": 5.0},
            {"id": "workout", "text": "Do Daily Workout / Cardio", "score_bonus": 5.0}
        ]
        cursor.execute("""
            INSERT INTO settings (wake_target, screen_target, morning_target, night_target, active_critic, checklist_items)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (
            "04:30",
            120,
            180,
            60,
            "drill",
            json.dumps(default_checklist)
        ))
        
    conn.commit()
    conn.close()

def get_settings():
    """Returns the settings as a dictionary."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM settings ORDER BY id DESC LIMIT 1")
    row = cursor.fetchone()
    conn.close()
    
    if row:
        data = dict(row)
        # Parse checklist items from JSON
        try:
            data["checklist_items"] = json.loads(data["checklist_items"])
        except Exception:
            data["checklist_items"] = []
        return data
        
    return {
        "wake_target": "04:30",
        "screen_target": 120,
        "morning_target": 180,
        "night_target": 60,
        "active_critic": "drill",
        "checklist_items": []
    }

def update_settings(wake_target, screen_target, morning_target, night_target, active_critic, checklist_items):
    """Updates the settings row."""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Serialize checklist_items if it is a list
    if not isinstance(checklist_items, str):
        checklist_str = json.dumps(checklist_items)
    else:
        checklist_str = checklist_items
        
    # Get active row ID
    cursor.execute("SELECT id FROM settings ORDER BY id DESC LIMIT 1")
    row = cursor.fetchone()
    
    if row:
        cursor.execute("""
            UPDATE settings 
            SET wake_target = ?, screen_target = ?, morning_target = ?, night_target = ?, active_critic = ?, checklist_items = ?
            WHERE id = ?
        """, (wake_target, screen_target, morning_target, night_target, active_critic, checklist_str, row["id"]))
    else:
        cursor.execute("""
            INSERT INTO settings (wake_target, screen_target, morning_target, night_target, active_critic, checklist_items)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (wake_target, screen_target, morning_target, night_target, active_critic, checklist_str))
        
    conn.commit()
    conn.close()
    return get_settings()

def get_all_ledger():
    """Returns all ledger entries in chronological order."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM ledger ORDER BY date ASC")
    rows = cursor.fetchall()
    conn.close()
    
    results = []
    for row in rows:
        item = dict(row)
        try:
            item["tasks_completed"] = json.loads(item["tasks_completed"]) if item["tasks_completed"] else []
        except Exception:
            item["tasks_completed"] = []
        results.append(item)
    return results

def upsert_ledger_entry(date, wake_time, screen_time_mins, social_media_mins, morning_zone_mins, night_zone_mins, discipline_score, tasks_completed):
    """Inserts or updates a ledger entry."""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    if not isinstance(tasks_completed, str):
        tasks_str = json.dumps(tasks_completed)
    else:
        tasks_str = tasks_completed
        
    cursor.execute("""
        INSERT INTO ledger (date, wake_time, screen_time_mins, social_media_mins, morning_zone_mins, night_zone_mins, discipline_score, tasks_completed)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(date) DO UPDATE SET
            wake_time = excluded.wake_time,
            screen_time_mins = excluded.screen_time_mins,
            social_media_mins = excluded.social_media_mins,
            morning_zone_mins = excluded.morning_zone_mins,
            night_zone_mins = excluded.night_zone_mins,
            discipline_score = excluded.discipline_score,
            tasks_completed = excluded.tasks_completed
    """, (
        date, wake_time, int(screen_time_mins), int(social_media_mins), 
        int(morning_zone_mins), int(night_zone_mins), float(discipline_score), tasks_str
    ))
    
    conn.commit()
    conn.close()
