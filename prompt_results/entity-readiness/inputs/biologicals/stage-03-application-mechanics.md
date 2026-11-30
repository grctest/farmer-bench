# Stage 3 — Application mechanics (`mycorrhizal_inoculant / seed_treatment`)

`applySoilAmendment` publishes uptake 1.12 over 120 days and 1.05 over 60 days; both are bounded by the 1.2 combined-uptake cap and reach persisted soil/crop state through live Night agronomy.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Handler | `applySoilAmendment` (soil-amendments.ts:142-240) | source-verified | present |
| Uptake factor | `amendmentUptakeFactor` (:342) → agronomy.ts:1253 | source-verified | present |
| Water factor | both profiles have `waterHoldingUplift: 0` (:49,:59) | source-verified | present (no-op) |
| N credit | both profiles `nitrogenCreditKgHa: 0` (:50,:60) | source-verified | present (no-op) |
| Stacking bound | `MAX_AMENDMENT_UPTAKE_FACTOR = 1.2` (:71) caps combined 1.12 × 1.05 | source-verified | present |
| Duration | `durationDays` 120/60, `untilYearIndex` (:202-203) | source-verified | present |

## Complete trace

- **Public tool/action:** `apply_soil_amendment`, aliases `amendmentId`/`amendment_id`, phase `M/A/E` (registry/soil-amendments.ts:21-38).
- **Registration/availability:** single entry; dispatcher validation/normalization at runner/tool-validation.ts:43 and tools/registry-types.ts:357.
- **Handler:** validates field/id/cap/cash/duplicate/stacking; cost from engine constant (:183-185).
- **Engine mutation:** appends record with authored duration; posts one balanced ledger pair.
- **Scheduler/Night caller:** `isActiveAmendment` (:121) bounds each profile; agronomy reads uptake at :1253.
- **Persisted state/invariants:** `runTick` (tick.ts:80), `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** `get_amendment_status`, `amendmentAlerts`.
- **Ledger/NAV:** at-most-once posting; `postLedgerEntry` (ledger.ts:141), `computeNav` (scoring.ts:757).

## Related findings

F-03 (no window gate), F-04 (alert enabling-tool name), F-05 (duplicate N helper, latent).

## Resolved / now-fixed

None newly resolved; the 1.2 cap is confirmed live and bounds stacking.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-03`, `F-04`. No runtime provider or full suite was run.
