# Stage 4 — Arrival discipline (Fully functional)

Purchase movements, six-day arrival standstill, quarantine, withdrawal and certificate prerequisites are state-derived and identical across outlets.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Executed | Pass | source-verified | `arrivalStandstill` (`engine/livestock-husbandry.ts`); `saleGateForHerd` (`livestock-cohorts.ts`); `certificateForHerd` (`livestock-movements.ts`) |
| Effective | Pass | source-verified | `livestockSaleGate` (`engine/livestock-sale-gate.ts`) blocks standstill/quarantine/withdrawal/certificate across all outlets |
| Recoverable | Pass | source-verified | gate result names enabling tool via `livestockSaleEnablingTool` |

## Trace

Buying appends a movement with purchase evidence; `arrivalStandstill` derives a six-day block; `replacementTargetForHerd` is advisory only (stage 6). No outlet bypass found. Rejection is non-destructive.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Standstill enforces across outlets | source-verified | `livestockSaleGate`, `arrivalStandstill`, `saleGateForHerd` |

No open finding. No runtime probe.
