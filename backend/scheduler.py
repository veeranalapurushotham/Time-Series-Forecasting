from apscheduler.schedulers.background import BackgroundScheduler
import glob, os
from model import train_and_forecast

scheduler = BackgroundScheduler()

def retrain_all():
    files = glob.glob('data/*.csv')
    for f in files:
        try:
            train_and_forecast(f)
            print(f"Retrained on {f}")
        except Exception as e:
            print(f"Error: {e}")

def start_scheduler():
    scheduler.add_job(retrain_all, 'interval', hours=6)
    scheduler.start()