from datetime import datetime, timezone
from pathlib import Path
import numpy as np
import pandas as pd
import requests

MARKET_URL = "https://donut-market-upload.donutmarket.workers.dev/mod/market"


def _series_volatility(arr) -> float:
    if not isinstance(arr, list) or len(arr) < 2:
        return 0.0
    s = pd.Series(arr, dtype="float64").dropna()
    if len(s) < 2 or s.mean() == 0:
        return 0.0
    return float(np.clip(s.std() / abs(s.mean()), 0.0, 2.0))


def _crash_risk_from_series(arr, current_val: float) -> float:
    if not isinstance(arr, list) or len(arr) < 3:
        return 0.2
    s = pd.Series(arr, dtype="float64").dropna()
    if len(s) < 3:
        return 0.2
    med = float(s.median())
    if med <= 0:
        return 0.2
    # Si la valeur actuelle est nettement sous la médiane récente, le risque de chute est élevé
    drop_ratio = max(0.0, (med - current_val) / med)
    vol = _series_volatility(arr)
    return float(np.clip(drop_ratio * 1.4 + vol * 0.25, 0.0, 0.95))


def fetch_market_df(save_snapshot: str = "data/market_snapshot.json", append_history: str = "data/history.csv") -> pd.DataFrame:
    resp = requests.get(MARKET_URL, timeout=15, headers={"User-Agent": "donut-ai/1.0"})
    resp.raise_for_status()
    payload = resp.json()

    raw_items = payload.get("items", []) if isinstance(payload, dict) else payload
    snapshot_at = payload.get("at") if isinstance(payload, dict) else None
    now_iso = snapshot_at or datetime.now(timezone.utc).isoformat()

    rows = []
    for rec in raw_items:
        if not isinstance(rec, dict):
            continue

        item_name = str(rec.get("k", "unknown"))
        stack_size = int(rec.get("b", 1) or 1)
        orders = float(rec.get("o", 0.0) or 0.0)
        ah_low = float(rec.get("a", 0.0) or 0.0)
        ah_avg = float(rec.get("am", ah_low) or ah_low)
        o7 = float(rec.get("o7", orders) or orders)
        om24 = float(rec.get("om24", orders) or orders)
        am24 = float(rec.get("am24", ah_avg) or ah_avg)
        volume_24h = float(rec.get("v24", 0.0) or 0.0)
        demand = float(rec.get("dem", 0.0) or 0.0)
        sp = rec.get("sp", [])
        spa = rec.get("spa", [])

        volatility = _series_volatility(sp)
        crash_risk = _crash_risk_from_series(sp, orders)

        rows.append({
            "timestamp": now_iso,
            "item": item_name,
            "stack_size": stack_size,
            "orders": orders,
            "ah_low": ah_low,
            "ah_avg": ah_avg,
            "o7": o7,
            "om24": om24,
            "am24": am24,
            "volume_24h": volume_24h,
            "demand": demand,
            "volatility": volatility,
            "crash_risk": crash_risk,
            "is_shop_item": False,
        })

    df = pd.DataFrame(rows)

    if save_snapshot and not df.empty:
        Path(save_snapshot).parent.mkdir(parents=True, exist_ok=True)
        df.drop(columns=["timestamp"]).to_json(save_snapshot, orient="records", indent=2)

    if append_history and not df.empty:
        hist_path = Path(append_history)
        hist_path.parent.mkdir(parents=True, exist_ok=True)
        header = not hist_path.exists()
        df.to_csv(hist_path, mode="a", header=header, index=False)

    return df
