# Stage 3 — Arrival discipline (fully functional)

Purchases create a six-day arrival standstill and require a certificate; early sales are refused across all outlets with a named enabling tool.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `buy_livestock` (`registry-livestock-sales.ts:1403`), `manage_livestock action=movement` |
| Reachable | Pass | source-verified | livestock domain |
| Executed | Pass | source-verified | `arrivalStandstill` (`livestock-husbandry.ts`), `livestockSaleGate` (`livestock-sale-gate.ts`) |
| Effective | Pass | source-verified | `STANDSTILL_BLOCK` with `daysRemaining` before any cash/inventory change |
| Observable | Pass | source-verified | `enablingTool:'manage_livestock action:standstill_status'` |
| Settled | Pass | source-verified | non-destructive rejection |
| Repeatable | Pass | source-verified | absolute ordinal |

## Trace

`arrivalStandstill(herd.movements, ordinal, herd.purchaseOnFile)` reads the retained earliest purchase row and the `purchaseOnFile` seam, so a cap rollover does not erase the standstill basis. `certificateForHerd` supplies the certificate prerequisite. The gate checks standstill before withdrawal/deadstock/certificate.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Standstill is state-derived | source-verified | `livestock-husbandry.ts#arrivalStandstill`, `livestock-sale-gate.ts#livestockSaleGate` |

No finding at this stage. No runtime probe.
