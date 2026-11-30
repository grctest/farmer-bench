# Production and sale — solo DIY farmer

**Verdict: Fully functional for technical production/sale — economics unproven (SOLO-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | crop/herd public paths to a sellable lot, delivery/direct sale | registries live | source-verified |
| Sale gates | `livestockSaleGate`, crop redirect, `settledLotPriceCents` | all outlets | source-verified |
| Settlement | cash/receivable, inventory reduction, NAV once | live | source-verified |
| Recovery | specific rejection codes + enabling tools | live | source-verified |
| Economics | no no-hire margin | SOLO-01 | committed-artifact |

## Trace

A solo farm can reach a sellable lot, deliver/direct-sell and settle cash/NAV once under the shared gates. No persona profitability claim (SOLO-01).

## How to fix

Add no-hire seed drivers.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — SOLO-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`. Historical stage analysis above is retained; no runtime probe was run.
