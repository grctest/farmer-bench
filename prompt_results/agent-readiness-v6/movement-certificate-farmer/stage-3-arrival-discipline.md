# Stage 3 — Arrival discipline (Fully functional)

Purchases append movement records; arrival standstill and certificate prerequisites are state-derived and identical across sale outlets.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Executed | Pass | source-verified | `arrivalStandstill` (`livestock-husbandry.ts`), purchase movement via `buyLivestock` |
| Effective | Pass | source-verified | `livestockSaleGate` blocks early sale until standstill/certificate satisfied |
| Recoverable | Pass | source-verified | enabling tool named by `livestockSaleEnablingTool` |

## Trace

Buying stock appends a purchase movement and certificate; `arrivalStandstill` derives the six-day block from state, not a caller label. All outlets read the same gate (stage 6). No bypass found.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Standstill state-derived | source-verified | `livestock-husbandry.ts#arrivalStandstill`, `livestock-sale-gate.ts` |

No open finding. No runtime probe.
