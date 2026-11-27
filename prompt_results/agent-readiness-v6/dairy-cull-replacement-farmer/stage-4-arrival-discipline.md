# Stage 4 — Arrival discipline (fully functional)

Purchased arrivals carry a six-day standstill, movement history and a certificate prerequisite; every live-animal outlet funnels through one authoritative gate.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_livestock action=movement`; `cull_livestock`, `send_to_processing`, `manage_livestock action=auction\|sell\|processor_delivery` |
| Reachable | Pass | source-verified | livestock domain; phase M/A/E |
| Executed | Pass | source-verified | `arrivalStandstill` (`livestock-husbandry.ts`), `certificateForHerd` (`livestock-movements.ts:383`), `livestockSaleGate` (`livestock-sale-gate.ts`) |
| Effective | Pass | source-verified | gate returns `STANDSTILL_BLOCK`, `CERTIFICATE_REQUIRED` etc. before any cash/inventory change |
| Observable | Pass | source-verified | `daysRemaining`, `enablingTool` on the gate result |
| Settled | Pass | source-verified | non-destructive rejection; no posting on block |
| Repeatable | Pass | source-verified | ordinal arithmetic |

## Trace

`livestockSaleGate` order: arrival standstill → quarantine → control zone → withdrawal (`saleGateForHerd`) → deadstock → certificate → broiler maturity. Each branch returns a structured code plus `livestockSaleEnablingTool(code)` (e.g. `manage_livestock action:standstill_status`, `manage_livestock action:movement`). `arrivalStandstill` reads `herd.movements` and `purchaseOnFile`.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| One authoritative gate with enabling tools | source-verified | `livestock-sale-gate.ts#livestockSaleGate`, `#livestockSaleEnablingTool` |
| Earliest purchase retained under cap | source-verified | `lat.md/livestock-systems.md#Movement, processing, and reportables` |

No finding at this stage. No runtime probe.
