import os
import pandas as pd
from datetime import datetime, timedelta
import random

LEDGER_FILE = "executive_agent_ledger.csv"

def generate_seed_data():
    columns = [
        "Date", 
        "Wake_Time", 
        "Screen_Time_Mins", 
        "Social_Media_Mins", 
        "Morning_Zone_Mins", 
        "Night_Zone_Mins", 
        "Discipline_Score"
    ]
    
    rows = []
    end_date = datetime.now() - timedelta(days=1)
    
    # Generate 30 days of data: 15 days baseline, 15 days sprint
    for i in range(29, -1, -1):
        current_date = end_date - timedelta(days=i)
        date_str = current_date.strftime("%Y-%m-%d")
        
        is_sprint = (i < 15)  # Last 15 days are the active sprint
        
        if not is_sprint:
            # Baseline: late wake up, high social media, low building
            # average wake time: 07:15 to 08:30
            h = random.choice([7, 8])
            m = random.randint(0, 59)
            wake_time = f"{h:02d}:{m:02d}"
            
            screen_time = random.randint(240, 450)
            social_time = random.randint(120, 240)
            morning_mins = random.randint(0, 45)
            night_mins = random.randint(0, 45)
        else:
            # Sprint: 04:30 Wake, 0 social media, target building mins
            # Wake time: 04:15 to 04:45 (mostly early)
            if random.random() < 0.8:
                h = 4
                m = random.randint(15, 30)
            else:
                h = 4
                m = random.randint(31, 45)
            wake_time = f"{h:02d}:{m:02d}"
            
            screen_time = random.randint(60, 160)
            # Social media: mostly 0, occasionally a small leak
            social_time = 0 if random.random() < 0.85 else random.randint(5, 15)
            
            # Morning Creator Chamber: Target 180 mins
            morning_mins = random.randint(150, 210)
            # Night SaaS: Target 60 mins
            night_mins = random.randint(45, 90)

        # Calculate score using the engine's formula
        wake_score = 1.0 if wake_time <= "04:30" else 0.0
        
        if social_time > 0:
            digital_score = 0.0
        elif screen_time <= 120:
            digital_score = 1.0
        elif screen_time <= 240:
            digital_score = 0.5
        else:
            digital_score = 0.0
            
        target_prod_mins = 240
        actual_prod_mins = morning_mins + night_mins
        prod_score = min(actual_prod_mins / target_prod_mins, 1.0)
        
        base_score = ((wake_score * 0.3) + (digital_score * 0.3) + (prod_score * 0.4)) * 100
        
        # Penalties (Deductions)
        social_penalty = social_time * 1.0
        screen_excess = max(0, screen_time - 120)
        screen_penalty = screen_excess * 0.2
        
        discipline_score = round(base_score - social_penalty - screen_penalty, 2)
        
        rows.append({
            "Date": date_str,
            "Wake_Time": wake_time,
            "Screen_Time_Mins": screen_time,
            "Social_Media_Mins": social_time,
            "Morning_Zone_Mins": morning_mins,
            "Night_Zone_Mins": night_mins,
            "Discipline_Score": discipline_score
        })
        
    df = pd.DataFrame(rows, columns=columns)
    df.to_csv(LEDGER_FILE, index=False)
    print(f"Generated {len(df)} historical entries in {LEDGER_FILE}")

if __name__ == "__main__":
    generate_seed_data()
