# Nutrient-sufficiency uptake farmer — audit index (current re-run)

Re-run against current `src/`, `lat.md/` and the committed reference artifact. Every prior finding was re-verified; resolved items are listed in `findings-and-fixes.md`. Evidence: **[S] source-verified**, **[R] runtime-probed**, **[A] committed-artifact**.

**Lens:** stage-shaped uptake and sufficiency convert soil N/P/K and pH into yield — nutrient physiology, not MRTN rate math. **Persona:** fixed-seed 365-day physiology-aware season; no MRTN optimization, no grain trading, no livestock, never touches a price. **Verdict:** the real uptake profile is now exposed by `get_nutrient_status` and beta uptake gates growth; four gaps remain (two Medium-High, one Medium, one Low), none Critical. Wet-spring retention is still dropped at completion, and the profit lens still prices pool sensitivity rather than physiology.

## Stage map

1. [Pool and pH orientation](stage-1-pool-and-ph-orientation.md) — N/P/K, pH, sufficiency read.
2. [Product-to-nutrient conversion](stage-2-product-to-nutrient-conversion.md) — products become soil units.
3. [Beta-shaped uptake over thermal time](stage-3-beta-shaped-uptake-over-thermal-time.md) — staged demand curves.
4. [Sufficiency and pH limits on growth](stage-4-sufficiency-and-ph-limits-on-growth.md) — pools/pH cap growth.
5. [Harvest export and profit](stage-5-harvest-export-and-profit.md) — counterfactual and profitability.

[Findings and fixes](findings-and-fixes.md) — severity-ranked, with resolved items and confirmed-working mechanics.
