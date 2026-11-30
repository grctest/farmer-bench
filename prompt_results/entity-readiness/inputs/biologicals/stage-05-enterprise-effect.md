# Stage 5 — Interaction with the enterprise (`mycorrhizal_inoculant / seed_treatment`)

Both biologicals reach persisted crop state through the live uptake path; their water and N contributions are zero by design, and dependent reads consume the stored record rather than a caller claim.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Quality/uptake path | agronomy.ts:1253 `amendmentUptakeFactor` | source-verified | present |
| Water/N paths | zero for both profiles (:49-50,:59-60) | source-verified | no-op by design |
| Persisted truth | `field.amendments` read by factor helpers | source-verified | present |
| Caller-declared effect | none | source-verified | present |

## Complete trace

- **Public tool/action:** `apply_soil_amendment` and treated-seed planting, neither with a claimed benefit argument.
- **Registration/availability:** shared registry chain.
- **Handler:** writes dated record and ledger pair (or no ledger for prepaid).
- **Engine mutation:** field record with 120/60-day authored span.
- **Scheduler/Night caller:** `runTick` (tick.ts:80) → agronomy at :1253; soil flux via soil.ts#applyNutrients (:637) where applicable.
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** status tool reads persisted factors.
- **Ledger/NAV:** `computeNav` (scoring.ts:757), `scoreFarmRun` (:968).

## Related findings

F-05 (duplicate N helper) is latent because both profiles have zero N credit.

## Resolved / now-fixed

Dependent reads consume `field.amendments`, never a caller label; confirmed.

## Evidence class note

All claims **source-verified**. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
