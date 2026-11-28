# Nutrient-sufficiency uptake farmer — audit index (re-run against current source)

Re-audit: every prior finding re-checked against current `src/`; resolved items labeled in `findings-and-fixes.md`. Evidence: **S** source-verified, **A** committed-artifact.

**Lens:** stage-shaped uptake and sufficiency convert soil N/P/K and pH into yield — nutrient physiology, not MRTN rate math. **Persona:** fixed-seed 365-day physiology-aware season; no MRTN optimization, grain trading or livestock; never touches a price. **Verdict:** the real uptake profile is now exposed by `get_nutrient_status`, and beta uptake gates growth; wet-spring retention remains unapplied and conflicting sufficiency strings persist.

## Stage map
1. [Pool and pH orientation](stage-1-pool-and-ph-orientation.md) — N/P/K and pH reads.
2. [Product-to-nutrient conversion](stage-2-product-to-nutrient-conversion.md) — products become nutrient units.
3. [Beta-shaped uptake over thermal time](stage-3-beta-shaped-uptake-over-thermal-time.md) — staged demand curves.
4. [Sufficiency and pH limits on growth](stage-4-sufficiency-and-ph-limits-on-growth.md) — pools/pH cap growth.
5. [Harvest export and profit](stage-5-harvest-export-and-profit.md) — counterfactual and profitability.

[Findings and fixes](findings-and-fixes.md).
