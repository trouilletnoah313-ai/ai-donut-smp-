import argparse
import json
import pandas as pd
from rich.console import Console
from rich.table import Table
from src.analyzer import analyze_donut_market
from src.fetcher import fetch_market_df
from src.translator import translate_item_fr


def main():
    parser = argparse.ArgumentParser(description="IA Trading DonutMarket (/orders & /ah)")
    parser.add_argument("--live", action="store_true", help="Récupérer les prix en direct depuis DonutMarket")
    parser.add_argument("--input", default="data/market_snapshot.json", help="Fichier JSON local des items")
    parser.add_argument("--budget", type=float, default=100000.0, help="Ton budget en jeu")
    parser.add_argument("--top", type=int, default=10, help="Nombre d'opportunités à afficher")
    args = parser.parse_args()

    console = Console()

    if args.live:
        df = fetch_market_df()
    else:
        with open(args.input, "r", encoding="utf-8") as f:
            df = pd.DataFrame(json.load(f))

    ranked = analyze_donut_market(df, budget=args.budget).head(args.top)

    table = Table(title=f"DonutMarket IA — Top {args.top} Opportunités (Budget : {args.budget:,.0f})")
    table.add_column("Item (FR)", style="cyan bold")
    table.add_column("/orders", justify="right")
    table.add_column("/ah low", justify="right")
    table.add_column("/ah avg", justify="right")
    table.add_column("Flip %", justify="right", style="green")
    table.add_column("Stratégie", style="yellow bold")
    table.add_column("Plan d'action exact")

    for _, row in ranked.iterrows():
        table.add_row(
            translate_item_fr(str(row["item"])),
            f"{row['orders']:,.0f}",
            f"{row['ah_low']:,.0f}",
            f"{row['ah_avg']:,.0f}",
            f"{row['flip_margin_pct']:.1f}%",
            row["strategy"],
            f"{row['action_plan']} ({row['why']})",
        )

    console.print(table)


if __name__ == "__main__":
    main()
