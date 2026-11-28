# Stage 5 — Heat damage

**Verdict: works where a persisted dryer exists.** Over-drying above the engine-owned ceiling produces a real value haircut and a `heat_damaged` grade that sale paths price. **[source-verified]**

**Design intent.** `lat.md/crops.md` expects heat damage to dock grade at settlement.

**Current source trace.**
- `drying.ts#MAX_DRYING_AIR_TEMP_C = 35` (~1030); `#effectiveDryingAirTempC` reads only persisted dryer state; `#heatDamageShare` (1053+) returns 0 at or below 35 °C or zero exposure, else a temperature/wetness/hours share clamped [0,1].
- `tools/registry/storage.ts` applies the realized share (`valueCents = round(value×(1−share))`, `grade:'heat_damaged'`, provenance) around ~923-935; `grade-discounts.ts#GRADE_DISCOUNTS:51` prices `heat_damaged` at 0.30 and sale paths alias it.

**Runtime probe.** `heatDamageShare({dryingTempC:40,moisturePct:20,exposureHours:24}) = 0.15`; at exactly 35 °C → 0. **[runtime-probed]**

**What works / gaps.** Real, bounded, engine-owned dockage. The seam is unreachable on a no-dryer farm because no effective air temperature exists there — the same root cause as stage 4. **[source-verified]**

**Fix (Low).** Pair the stage-4 `NO_DRYER`/default-dryer fix with a defined effective air temperature so heat damage remains meaningful for all drying paths.
