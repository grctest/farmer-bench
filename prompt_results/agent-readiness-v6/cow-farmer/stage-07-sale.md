# Stage 7: Sale

Milk lots, processed beef/cull lots, auction and processor delivery under shared sale gates.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `sell_product`, `process_livestock`, `send_to_processing`, `manage_livestock sell|auction|processor_delivery`, `manage_markets`. |
| Reachable | Partial | Withdrawal, quarantine, standstill, certificate and welfare gates; not re-probed. |
| Executed | Verified (symbol) | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `registry-livestock-depth.ts#manageLivestockDepth`, `engine/livestock-sale-gate.ts#livestockSaleGate`. |
| Effective | Partial | One gate shared by outlets; processor acceptance requires welfare `50` while live/cull outlets discount instead (`lat.md/livestock-systems.md:109`). Caller prices ignored. |
| Observable | Verified (doc) | Specific refusal codes; movement certificates via `issueMovementCertificate`. |
| Settled | Partial | Cash vs receivable on processor paths; `procedureAdjustedSaleCents` adjusts procedurally. |
| Repeatable | Verified (doc) | Processor slot ledger keyed per processor. |

## Trace

- Public tool/action: outlets above.
- Registration/availability: markets and livestock-sales groups.
- Handler: `sellLivestockProduct`, `manageLivestockDepth`.
- Engine mutation: head/value removal, inventory lot, movement record, processor slot booking.
- Scheduler/Night caller: processor delivery on Night.
- Persisted state/invariants: inventory, movement history (`HERD_MOVEMENT_CAP` 256), withdrawal stamps.
- Observation/alert: sale-gate codes.
- Ledger/NAV: one-time cash/receivable posting.
- Source symbol: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- Evidence class: source-verified symbols + committed-artifact.

## Verdict

Partially functional. Outlet parity is by design through one gate; no sale was executed here to confirm one-time posting.
