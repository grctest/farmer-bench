# Stage 1 — Orientation (mite seasonality)

**Intent.** The agent must see mite load, season and treatment windows before treating (`lat.md/livestock.md#Apiary`, `lat.md/precision-agronomy.md`, `lat.md/weather.md`).

**Source-verified [S].** `get_bee_treatment_guard` and `get_apiary_quality` are registered. `get_apiary_quality` (`foundation.ts:609-663`) reports `miteLevel`, `honeyWithdrawalUntilTick`/`Active`, `healthPct`. `ApiaryObservation:948+` carries `varroaSeasonFactor` and `miteDynamics` (including `predictedThresholdDay` at `:984-989`).

**Findings.**
- **Medium (F39-03) [S]** — seasonality fields are only in observation, not in `get_apiary_quality`; the primary tool gives a bare `miteLevel` with no seasonal context. **Fix:** add both fields.
- **Low (F39-04) [S]** — the exact sale-block date from a treatment withdrawal is not surfaced in the guard. **Fix:** surface it.

**Resolved:** mite load and treatment-guard tools are reachable pre-damage — confirmed.
