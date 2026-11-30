# Stage 5 — Interaction with the enterprise (`compost`)

The amendment's uptake, water and nitrogen effects are consumed by live Night agronomy and soil-N flux paths, so they reach persisted crop/soil state; dependent reads use the stored record rather than any caller-declared benefit.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Quality/uptake path | agronomy.ts:1253 `amendmentUptakeFactor` | source-verified | present |
| Water path | agronomy.ts:1488 `amendmentWaterFactor` | source-verified | present |
| N path | agronomy.ts:894 → crop-nutrients.ts#`amendmentNitrogenCreditPerTick` → soil.ts#`applyNutrientFlux` | source-verified | present |
| Persisted truth | `FieldState.amendments` read by every factor helper | source-verified | present |
| Caller-declared effect | none: `apply_soil_amendment` takes only field id and product id | source-verified | present |

## Complete trace

- **Public tool/action:** `apply_soil_amendment` (no claimed yield/quality argument); `get_amendment_status` reads persisted factors.
- **Registration/availability:** tools/registry/soil-amendments.ts:21-58, gated by the shared registry/availability chain.
- **Handler:** writes only the dated record and ledger posting.
- **Engine mutation:** `postLedgerEntry` (ledger.ts:141) and field record update.
- **Scheduler/Night caller:** `runTick` (tick.ts:80) → Night agronomy calls the three factor helpers with the completed clock; `applyNutrients` (soil.ts:637) applies the N flux.
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115) checks cash/ledger agreement after settlement.
- **Observation/alert:** status tool and alerts disclose the persisted factors.
- **Ledger/NAV:** `computeNav` (scoring.ts:757) and `scoreFarmRun` (:968) consume persisted crop/soil/cash state.

## Related findings

F-05 (N window uses capped `untilDay`, not authored span) — the only seam where the Night N path and the status helper can disagree.

## Resolved / now-fixed

Dependent reads were re-verified to consume `field.amendments`, never a caller label; no finding.

## Evidence class note

All claims **source-verified**. No settlement outcome was runtime-probed. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
