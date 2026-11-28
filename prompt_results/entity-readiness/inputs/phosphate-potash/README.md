# Entity readiness audit — phosphate & potash fertilizer (`fertilizer-p2o5` / `fertilizer-k2o`)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** — catalog identity, purchase/inventory, P/K conversion into soil pools, the published runoff thresholds (P 12 kg/ha, K 90 kg/ha) with a live nightly caller, observation and settlement are source-verified; expiry is a caller label with an override, rate has no published ceiling, and fallback schemas over-advertise ignored keys. Economic viability: **Not verifiable** by source alone; no fixed-seed 365-day dispatcher run was executed.

The audited question is whether ONE P2O5/K2O input pair is simulated end to end. Current source implements a live loop `order_input -> placeInputOrder -> start_work_order (fertilize_soil) -> completion -> applyNutrients -> yield/NAV`, with a live P/K runoff loss path (`phosphorusPotassiumRunoffKgHa` called from `agronomy-field-weather.ts`).

## Persona and evidence basis

Fixed seed/ruleset/scenario/horizon: seed `'farmbench'` default; ruleset `standard`; opening scenario has a corn stand with cash and available product; horizon 365 days. The persona buys and applies P/K in the right window and rate and verifies the soil state change. **No dispatcher probe, `bun test`, live provider or check chain was run** (no authorization). Current claims are **source-verified**; prior packs **historical/committed-artifact**; nothing **runtime-probed**.

- Products: `fertilizer.json#fertilizer-p2o5`, `#fertilizer-k2o`.
- Runoff: `PHOSPHORUS_RUNOFF_THRESHOLD_KGHA = 12`, `POTASSIUM_RUNOFF_THRESHOLD_KGHA = 90` (`soil.ts` 1240-1242).
- Removal basis: ~0.40 P2O5 and 0.30 K2O per corn bushel (scope guardrail).

## Stage index

1. [01 Identity/catalog](stage-01-identity-catalog.md) · 2. [02 Purchase/inventory](stage-02-purchase-inventory.md) · 3. [03 Application mechanics](stage-03-application-mechanics.md) · 4. [04 Best/worst use](stage-04-best-worst-use.md) · 5. [05 Enterprise effect](stage-05-enterprise-effect.md) · 6. [06 Observation/alerts](stage-06-observation-alerts.md) · 7. [07 Failure/recovery](stage-07-failure-recovery.md) · 8. [08 Profit/repeatability](stage-08-profit-repeatability.md) · [Findings](findings-and-fixes.md) · [Verification](verification.md)

## Ranked findings

- **F-I1 [High]** expiry is a caller-supplied label with an override on the application path
- **F-I2 [Medium]** no hard upper bound on application rate
- **F-I5 [Medium]** economic viability not established by source
- **F-I4 [Low]** fallback schemas over-advertise ignored arguments

**Now-fixed/removed items:** **F-I3 (`nitrogenRetentionFactor`) removed as not applicable** — for `fertilizer-p2o5`/`fertilizer-k2o`, `fertilizerNutrientApplication` (fertilizer.ts 59-66) converts phosphorus/potassium and never reads the retention factor; the stale pack copied an N-specific finding. This is a scope correction, not a source fix. No prior finding was fixed by recent source changes. Confirmed-positive: P/K runoff thresholds are live via `phosphorusPotassiumRunoffKgHa` (`soil.ts` 1251-1282) called from `agronomy-field-weather.ts` 302 and observation/sensor tools.
