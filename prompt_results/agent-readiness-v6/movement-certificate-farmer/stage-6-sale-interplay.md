# Stage 6 - Sale interplay

Do `cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock action=auction|processor_delivery|sell` and `sell_product` enforce certificate, standstill, quarantine, withdrawal and deadstock gates with parity, and name the enabling recovery tool?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | all outlets registered |
| Reachable | Pass | gate before settlement |
| Executed | Pass | handlers call the gate |
| Effective | Pass | one authority |
| Observable/recoverable | Pass | codes + enabling tool |
| Settled/durable | Pass | no posting on rejection |
| Repeatable | Pass | retry after clearing |

## Trace

- **Tool/schema:** the six outlets.
- **Registration/availability:** markets, livestock depth, animal-care, livestock sales registries.
- **Handler:** `livestockSaleGate` from each.
- **Engine mutation:** none on rejection.
- **Scheduler/Night caller:** n/a.
- **Persisted state/invariants:** herd certificates/treatments/quarantine.
- **Observation/alert:** gate alerts.
- **Ledger/NAV:** none on rejection.
- **Source symbols:** `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (`:405`), `#certificateForHerd` (in `livestock-movements.ts:423`); `livestock-health.ts#checkLivestockSaleAllowed`.
- **Evidence class:** source-verified.

## Assessment

Functional. Certificate requirement is the last prerequisite before maturity, and every outlet forwards the same gate code and enabling tool.
