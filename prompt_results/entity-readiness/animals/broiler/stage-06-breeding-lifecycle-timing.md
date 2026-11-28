# Stage 6 — Breeding and lifecycle timing

Verdict: works. Evidence: source-verified.

Shared hatchery seam: `manage_poultry` exposes `set_eggs`/`place` (`tools/registry/poultry.ts:167,183`); `poultry.ts#INCUBATION_DAYS = 21` is enforced in `advanceHatcheryNight:199-260`; `placeChicks:269` checks housing cap; `labor-system.ts:694-695` runs hatchery and layer-program passes at Night. `BROILER_GROWOUT_DAYS = 63` (`poultry.ts:25`) and `SPECIES_GROWTH_CURVES.broiler`: 0.04 kg birth, 3.5 kg market at 63 d, FCR 1.8, mortality 0.0007/day (`livestock-growth.ts:51-62`; calibrated baseline `calibrated-livestock.ts:64-69`).

Too-early sale forfeits live weight because `live_sale_only` means no daily accrual (catalog `daily_product_units_per_head:0`); too-late sale burns feed against FCR 1.8 with no further gain (`weightAtAgeKg` caps at market). The whole cycle fits 365 days and a second batch can reuse the same seam. B-F1 notes the missing agent-facing proof; B-F5 notes the cull-class mismatch.
