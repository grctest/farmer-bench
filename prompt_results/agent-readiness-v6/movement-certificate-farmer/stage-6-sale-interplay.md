# Stage 6 — Sale interplay (fully functional)

Certificate, standstill, quarantine, withdrawal and deadstock gates have all-outlet parity through the single authoritative gate with named recovery tools.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock action=auction\|processor_delivery\|sell`, `sell_product` |
| Reachable | Pass | source-verified | livestock/markets domains |
| Executed | Pass | source-verified | `livestockSaleGate` (`engine/livestock-sale-gate.ts`) |
| Effective | Pass | source-verified | `CERTIFICATE_REQUIRED` with `enablingTool:'manage_livestock action:movement'`; all other codes mapped by `livestockSaleEnablingTool` |
| Observable | Pass | source-verified | `certificateId`, `daysRemaining`, `blockedIds` on results |
| Settled | Pass | source-verified | rejection before cash/inventory change; evasion fine once-only |
| Repeatable | Pass | source-verified | ordinal/tick arithmetic |

## Trace

`certificateForHerd(herd, ordinal)` returns a `CERT-NATIVE-<herdId>` certificate for a native herd with no purchase movements, or a persisted certificate from `purchaseOnFile`/movement rows after a purchase. A herd with movements but no certificate is blocked at every outlet before head removal. `livestockSaleEnablingTool` names real recovery actions for each code.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| All-outlet parity | source-verified | `livestock-sale-gate.ts#livestockSaleGate` and its tool callers |
| Certificate recovery named | source-verified | `livestockSaleEnablingTool('CERTIFICATE_REQUIRED')` |

No finding at this stage. No runtime probe.
