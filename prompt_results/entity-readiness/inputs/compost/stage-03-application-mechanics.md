# Stage 3 — Application mechanics (`compost`)

`applySoilAmendment` persists a bounded dated record and publishes uptake 1.04, water +0.08 and N 18 kg/ha over the authored 365-day span; the factors are consumed each tick by Night agronomy and soil-N flux, so the effect reaches real soil/crop state rather than a notice.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Handler | `applySoilAmendment` (soil-amendments.ts:142-240) | source-verified | present |
| Uptake factor | `amendmentUptakeFactor` (:342) → agronomy.ts:1253 | source-verified | present |
| Water factor | `amendmentWaterFactor` (:358) → agronomy.ts:1488 | source-verified | present |
| N credit | `amendmentNitrogenCreditPerTick` (crop-nutrients.ts:38-54) → agronomy.ts:894 → `applyNutrientFlux` | source-verified | present, window drift (F-05) |
| Duration | `durationDays`/`untilYearIndex` (:202-203), `amendmentEndOrdinal` (:112) | source-verified | present |
| Stacking bound | `MAX_AMENDMENT_UPTAKE_FACTOR = 1.2`, `MAX_AMENDMENTS_PER_FIELD = 6` (:68-71) | source-verified | present |

## Complete trace

- **Public tool/action:** `apply_soil_amendment`, aliases `amendmentId`/`amendment_id`, phase `M/A/E` (tools/registry/soil-amendments.ts:21-38).
- **Registration/availability:** single entry in `TOOL_REGISTRY` (:579); dispatcher validation/normalization at runner/dispatcher.ts:901 and runner/tool-validation.ts:43.
- **Handler:** validates field, product id, record cap, duplicate clock stamp, active-same-id count and cash; computes `cost = max(1, round(acres × 4200)) + optional penalty` (:148-188).
- **Engine mutation:** appends `AmendmentRecord` with `durationDays: 365`, `untilDay: min(730, day+365)`, `untilYearIndex`; posts one cash/fertilizer ledger pair (:192-231).
- **Scheduler/Night caller:** agronomy reads uptake (:1253), water (:1488) and per-tick N (:894) through the completed-clock path.
- **Persisted state/invariants:** record survives ticks; `runTick` (tick.ts:80) advances four phases/day; `assertStateInvariants` (state/invariants.ts:115) at commit.
- **Observation/alert:** `get_amendment_status`; `amendmentAlerts` (:251).
- **Ledger/NAV:** at-most-once balanced posting; `postLedgerEntry` (ledger.ts:141), `computeNav` (scoring.ts:757), `scoreFarmRun` (:968).

## Related findings

F-03 (no application-window gate), F-05 (capped `untilDay` used for N amortization), F-06 (alert enabling-tool name drift).

## Resolved / now-fixed

Long-duration persistence is confirmed live: `durationDays` and `untilYearIndex` keep a 365-day (and the biochar 730-day) record from shrinking to the capped stamp.

## Evidence class note

All claims **source-verified**; no dispatcher run or `bun test`. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-03`, `F-06`. No runtime provider or full suite was run.
