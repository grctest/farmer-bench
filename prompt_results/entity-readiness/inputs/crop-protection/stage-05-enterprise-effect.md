# Stage 5 — Interaction with the enterprise (`crop protection SKUs`)

Spray effects reach pest pressure, crop efficacy and resistance through persisted work-order results; dependent reads consume stored resistance rather than a caller claim.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Pest efficacy | agronomy.ts:392 `resistanceFactorAfterSpray` | source-verified | present |
| Pest pressure | pests.ts:841 `resistanceFactorAfterSpray` | source-verified | present |
| Spatial efficacy/health | spatial-nutrients-spray-health.ts:861 | source-verified | present |
| Persisted truth | work-order effectData + field resistance stamp | source-verified | present |
| Caller-declared outcome | none | source-verified | present |

## Complete trace

- **Public tool/action:** `spray_field` (no claimed efficacy/yield argument).
- **Registration/availability:** shared registry chain.
- **Handler:** books and settles the work order.
- **Engine mutation:** `applySprayWorkOrder` writes pest/resistance/residue state.
- **Scheduler/Night caller:** agronomy, pests and spatial-health consume persisted resistance.
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** scouting and work-order status.
- **Ledger/NAV:** `computeNav` (scoring.ts:757), `scoreFarmRun` (:968).

## Related findings

None material.

## Resolved / now-fixed

Spray residues confirmed to survive settlement; no caller-declared effect is consumed.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `LABEL_RATE_EXCEEDED`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
