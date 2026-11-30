# Stage 5 — Interaction with the enterprise (`biochar`)

Biochar's uptake and water effects reach persisted crop/soil state through live Night agronomy; its nitrogen credit is zero by design, so the capped-`untilDay` amortization seam has no material N consequence for this entity.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Quality/uptake path | agronomy.ts:1253 | source-verified | present |
| Water path | agronomy.ts:1488 | source-verified | present |
| N path | `amendmentNitrogenCreditPerTick` (crop-nutrients.ts:38), skipped when `nitrogenCreditKgHa <= 0` (:46) | source-verified | no-op by design |
| Persisted truth | `field.amendments` read by all factor helpers | source-verified | present |
| Caller-declared effect | none | source-verified | present |

## Complete trace

- **Public tool/action:** `apply_soil_amendment` (no claimed benefit argument).
- **Registration/availability:** shared registry chain.
- **Handler:** writes only the dated record and ledger pair.
- **Engine mutation:** field record with 730-day authored span.
- **Scheduler/Night caller:** `runTick` (tick.ts:80) → agronomy factors at :1253/:1488; `applyNutrients` (soil.ts:637) for any N flux.
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** status tool reads persisted factors.
- **Ledger/NAV:** `computeNav` (scoring.ts:757), `scoreFarmRun` (:968).

## Related findings

None material for this entity. The capped-`untilDay` amortization drift in `crop-nutrients.ts:48` is latent only because biochar carries no N.

## Resolved / now-fixed

Dependent reads consume `field.amendments`, never a caller label; confirmed.

## Evidence class note

All claims **source-verified**. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `agronomy.ts`, `crop-operations.ts`, `fertilizer.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
