# Stage 4 — Brooders

**Question:** does `assessBrooder` coverage reduce losses, and does placement actually mutate herd state?

## Source-verified mechanics

- `assessBrooder(brooderTempC, ageDays)` (`src/farmbench/engine/livestock-ration.ts:582-610`) targets `max(24, 33 - floor(age/7)*3) °C`; below target−3 → `BROODER_COLD` (2% mortality, 3 health), above target+4 → `BROODER_HOT` (0.8%, 2 health), else `BROODER_OK`.
- `herdDiscipline` invokes it only when the herd is `broiler` or `layer` **and** `brooderTempC !== undefined || daysSinceBirth <= 21`, with a drifted default `brooderTempC = weather.tMaxC - BROODER_AMBIENT_DRIFT_C_PER_TICK * min(4, daysSinceBirth)` (`livestock-husbandry.ts:447-464`). Penalties add to health/mortality and `headLost += ceil(head * mortalityRate)` (`:457-463`).
- `manage_livestock action=microclimate` writes `brooderTempC` to the herd seam (`livestock.ts:90`; `input-schema-fallbacks` lists `brooderTempC`), so placement is a persisted, priced mutation read by the next tick.

## Gaps / broken

- The brooder leg is **species-gated to poultry**. Calves/lambs/piglets never get a brooder assessment even if an agent sets `brooderTempC`; the persona's "young stock" beyond chicks is not covered here.
- The default `brooderTempC` drifts from regional tMax, not from a brooder asset's thermostat; without an explicit tool write, a cold snap can silently move the flock into `BROODER_COLD`.

**Verdict:** works for poultry with real state mutation; species coverage is narrow. **Runtime-probed: none.**
