# Stage 5 — Heat damage

**Verdict: Works.** Over-drying above the engine-owned ceiling produces a real value haircut and a `heat_damaged` grade that sale paths price.

**Design intent.** `lat.md/crops.md` expects heat damage to dock grade at settlement; the prompt asks whether the dock is real.

**Source-verified trace (S).**
- `drying.ts#MAX_DRYING_AIR_TEMP_C = 35` (`:1030`); `#effectiveDryingAirTempC` (`:1038-1046`) reads only persisted dryer state (clamped 0–120) so a caller cannot name a comfortable temperature; `#heatDamageShare` (`:1053-1067`) returns 0 at or below 35 °C or zero exposure, else `(temp−35)/40 × wetness × hours × 0.05`, clamped `[0,1]`.
- `dryingHeatDamageApplies` (`:1082`) and the idempotency stamp (`DryingHeatDamageStamp`, `:1069-1074`) stop a re-dry from compounding the discount.
- `tools/registry/storage.ts:923-935` applies the realized share: `valueCents = round(value×(1−share))`, `grade:'heat_damaged'`, `heatDamageApplied` provenance. `grade-discounts.ts#GRADE_DISCOUNTS:51` prices `heat_damaged` at 0.30; sale paths alias this table (`market-sale-paths.ts:128-129`, `elevator.ts#gradePriceMultiplier:302`).

**Runtime probe (R).** `heatDamageShare({dryingTempC:40,moisturePct:20,exposureHours:24}) = 0.15`; at exactly 35 °C → `0`.

**What works / gaps.** Real, bounded, engine-owned dockage with provenance. Gap: heat damage only applies when `persistedDryer` state exists; a farm drying without a persisted dryer also has no temperature source, so the heat seam is unreachable there (consistent with the no-dryer gap in stage 4).

**Fix.** Pair the stage-4 `NO_DRYER` fix with a default effective air temperature so heat damage remains defined for all drying paths (Low: `drying.ts#effectiveDryingAirTempC`, `tools/registry/storage.ts#dryBatch`).
