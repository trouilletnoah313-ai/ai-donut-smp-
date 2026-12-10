import pandas as pd


def analyze_donut_market(df: pd.DataFrame, budget: float = 100_000.0) -> pd.DataFrame:
    data = df.copy()

    # On exclut les items vendus au /shop (non rentables en flip AH classique)
    if "is_shop_item" in data.columns:
        data = data[~data["is_shop_item"].fillna(False)].copy()

    # Calculs exacts façon DonutMarket : Flip profit = AH low - Orders
    data["flip_profit"] = data["ah_low"] - data["orders"]
    data["flip_margin_pct"] = (data["flip_profit"] / data["orders"].replace(0, pd.NA)) * 100
    data["flip_margin_pct"] = data["flip_margin_pct"].fillna(0.0)

    # Écart entre AH low et AH average (détecte si AH low est anormalement gonflé)
    data["ah_premium_pct"] = ((data["ah_low"] - data["ah_avg"]) / data["ah_avg"].replace(0, pd.NA)) * 100
    data["ah_premium_pct"] = data["ah_premium_pct"].fillna(0.0)

    # Capacité d'achat avec ton budget
    data["max_qty"] = (budget // data["orders"].clip(lower=1)).astype(int)
    data["est_total_profit"] = data["flip_profit"] * data["max_qty"]

    # Facteur de sécurité (Crash detector + liquidité)
    risk_factor = 1.0 - data["crash_risk"].clip(0.0, 0.95)
    liquidity_bonus = data["volume_24h"].clip(lower=0) / (data["volume_24h"].max() + 1e-6)

    # Pénalité si ah_low dépasse ah_avg de plus de 25% (risque de ne pas vendre vite)
    overprice_penalty = data["ah_premium_pct"].apply(lambda x: 0.65 if x > 25 else 1.0)

    data["ai_score"] = (
        (data["flip_profit"].clip(lower=0) * 0.4)
        + (data["flip_margin_pct"].clip(lower=0) * 12.0)
        + (liquidity_bonus * 30.0)
    ) * risk_factor * overprice_penalty

    def decide_strategy(row):
        if row["crash_risk"] >= 0.70:
            return (
                "ALERTE CRASH",
                "Orders soutenus par peu d'ordres (Crash detector)",
                f"Ne pas stocker — vendre vite <= {row['ah_avg']:,.0f}",
            )
        if row["flip_profit"] > 0 and row["flip_margin_pct"] >= 12 and row["ah_premium_pct"] <= 25:
            sell_target = min(row["ah_low"] - 1, row["ah_avg"] * 1.10)
            return (
                "ORDER FLIP",
                f"Profit estimé: +{row['est_total_profit']:,.0f} ({row['max_qty']}x)",
                f"Acheter /orders <= {row['orders']:,.0f} -> Vendre /ah ~ {sell_target:,.0f}",
            )
        if row["orders"] < row["ah_avg"] * 0.80 and row["volume_24h"] >= 200:
            return (
                "INVESTIR / HOLD",
                "Prix /orders décoté vs moyenne AH",
                f"Accumuler <= {row['orders']:,.0f} -> Cible {row['ah_avg']:,.0f}",
            )
        if row["flip_profit"] <= 0:
            return ("ÉVITER", "Pas d'écart positif entre /orders et /ah", "-")
        return (
            "SCALP / SURVEILLER",
            "Marge faible ou AH temporairement haut",
            f"Entrer /orders <= {row['orders'] * 0.95:,.0f}",
        )

    decisions = data.apply(decide_strategy, axis=1)
    data["strategy"] = [d[0] for d in decisions]
    data["why"] = [d[1] for d in decisions]
    data["action_plan"] = [d[2] for d in decisions]

    return data.sort_values(by="ai_score", ascending=False).reset_index(drop=True)
