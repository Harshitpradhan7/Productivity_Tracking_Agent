import os
import pandas as pd
import database

CSV_FILE = os.path.join(os.path.dirname(__file__), "executive_agent_ledger.csv")

def run_migration():
    print("Initializing SQLite database...")
    database.init_db()
    
    if not os.path.exists(CSV_FILE):
        print(f"No CSV database found at {CSV_FILE}. A clean SQLite DB was initialized.")
        return
        
    print(f"Reading historical records from {CSV_FILE}...")
    df = pd.read_csv(CSV_FILE)
    
    if df.empty:
        print("CSV ledger is empty. Nothing to migrate.")
        return
        
    print("Migrating records to SQLite...")
    conn = database.get_db_connection()
    cursor = conn.cursor()
    
    inserted_count = 0
    for idx, row in df.iterrows():
        # Parse fields
        date = str(row["Date"]).strip()
        wake_time = str(row["Wake_Time"]).strip()
        screen_time = int(row["Screen_Time_Mins"])
        social_time = int(row["Social_Media_Mins"])
        morning_mins = int(row["Morning_Zone_Mins"])
        night_mins = int(row["Night_Zone_Mins"])
        discipline_score = float(row["Discipline_Score"]) if not pd.isna(row["Discipline_Score"]) else 0.0
        
        # Migrate Date format to YYYY-MM-DD if needed for standardized queries
        # The CSV has dates like 5/29/2026 or 2026-06-28.
        # Let's standardize them.
        try:
            parsed_date = pd.to_datetime(date)
            date_std = parsed_date.strftime("%Y-%m-%d")
        except Exception:
            date_std = date
            
        cursor.execute("""
            INSERT OR REPLACE INTO ledger (date, wake_time, screen_time_mins, social_media_mins, morning_zone_mins, night_zone_mins, discipline_score, tasks_completed)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            date_std, wake_time, screen_time, social_time, morning_mins, night_mins, discipline_score, "[]"
        ))
        inserted_count += 1
        
    conn.commit()
    conn.close()
    print(f"Migration completed successfully. {inserted_count} rows migrated.")

if __name__ == "__main__":
    run_migration()
