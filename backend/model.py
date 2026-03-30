import pandas as pd
import numpy as np
from statsmodels.tsa.arima.model import ARIMA
from sklearn.metrics import mean_absolute_error

def train_and_forecast(filepath, steps=10):
    df = pd.read_csv(filepath, parse_dates=['date'], index_col='date')
    series = df['value']

    # split 80/20 for accuracy score
    split = int(len(series) * 0.8)
    train, test = series[:split], series[split:]

    # MAE on test portion
    try:
        test_model = ARIMA(train, order=(2, 1, 2)).fit()
        test_pred  = test_model.forecast(steps=len(test))
        mae        = round(mean_absolute_error(test, test_pred), 2)
    except Exception:
        mae = None

    # full model on all data
    full_model  = ARIMA(series, order=(2, 1, 2)).fit()
    forecast    = full_model.forecast(steps=steps)

    # confidence intervals
    forecast_res = full_model.get_forecast(steps=steps)
    conf_int     = forecast_res.conf_int(alpha=0.2)
    lower        = [round(v, 2) for v in conf_int.iloc[:, 0].tolist()]
    upper        = [round(v, 2) for v in conf_int.iloc[:, 1].tolist()]

    # historical data (last 30 points)
    history = df['value'].tail(30).reset_index()
    history_list = [
        {"date": str(row['date'])[:10], "value": round(row['value'], 2)}
        for _, row in history.iterrows()
    ]

    return {
        "forecast": [round(v, 2) for v in forecast.tolist()],
        "lower":    lower,
        "upper":    upper,
        "mae":      mae,
        "history":  history_list
    }