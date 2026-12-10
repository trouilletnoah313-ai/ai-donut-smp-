import pandas as pd
from sklearn.ensemble import RandomForestRegressor

FEATURES = ["buy_price", "sell_price", "volume_24h", "volatility", "crash_risk"]


def train_and_predict(history_df: pd.DataFrame, current_df: pd.DataFrame) -> pd.Series:
    if history_df.empty or len(history_df) < 10:
        margin = ((current_df["sell_price"] - current_df["buy_price"]) / current_df["buy_price"].clip(lower=1)) * 100
        return margin.round(2)

    X_train = history_df[FEATURES].fillna(0)
    y_train = history_df["future_margin_pct"].fillna(0)

    model = RandomForestRegressor(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)

    X_curr = current_df[FEATURES].fillna(0)
    preds = model.predict(X_curr)
    return pd.Series(preds, index=current_df.index).round(2)
