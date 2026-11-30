# Stage 3 — Application mechanics (`biochar`)

`applySoilAmendment` publishes uptake 1.07 and water +0.12 and preserves the authored 730-day span; the factors reach persisted soil/crop state through live Night agronomy callers.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Handler | `applySoilAmendment` (soil-amendments.ts:142-240) | source-verified | present |
| Uptake factor | `amendmentUptakeFactor` (:342) → agronomy.ts:1253 | source-verified | present |
| Water factor | `amendmentWaterFactor` (:358) → agronomy.ts:1488 | source-verified | present |
| N credit | `amendmentNitrogenCreditPerTick` (crop-nutrients.ts:38); biochar N = 0, no credit | source-verified | present (no-op by design) |
| Duration | `durationDays: 730`, `untilYearIndex`, `amendmentEndOrdinal` (:112-118,202-204) | source-verified | present |
| Stacking bound | `MAX_AMENDMENT_UPTAKE_FACTOR = 1.2` (:71) | source-verified | present |

## Complete trace

- **Public tool/action:** `apply_soil_amendment`, aliases `amendmentId`/`amendment_id`, phase `M/A/E` (registry/soil-amendments.ts:21-38).
- **Registration/availability:** single entry; dispatcher validation via runner/tool-validation.ts:43 and normalization via tools/registry-types.ts:357.
- **Handler:** validates field/id/cap/cash/duplicate/stacking; `cost = max(1, round(acres × 9800)) + penalty` (:183-185).
- **Engine mutation:** record with `durationDays: 730`; `untilDay` capped at 730 but end ordinal uses authored span (:192-204).
- **Scheduler/Night caller:** `isActiveAmendment` (:121) keeps a late-year application active into the next year; agronomy reads uptake/water at :1253/:1488.
- **Persisted state/invariants:** `runTick` (tick.ts:80), `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** `get_amendment_status`, `amendmentAlerts`.
- **Ledger/NAV:** one balanced posting; `postLedgerEntry` (ledger.ts:141), `computeNav` (scoring.ts:757).

## Related findings

F-03 (no window gate), F-04 (alert enabling-tool name drift).

## Resolved / now-fixed

Long-duration carryover is confirmed; the prior "record shrinks to 730-capped stamp" finding no longer reproduces.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `agronomy.ts`, `crop-operations.ts`, `fertilizer.ts`. Open finding(s) carried here: `F-03`, `F-04`. No runtime provider or full suite was run.
