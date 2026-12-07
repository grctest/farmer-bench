# Stage 8 — Profit and repeatability

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: reconcile raw stems, line capital, labour/energy, spoilage, packaging and value-added revenue into cash, receivables, inventory and NAV; repeat a second batch/sale cycle and a year boundary.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | status and sale tools | source-verified |
| Reachable | Yes | second batch allowed while under `MAX_PROCESSING_BATCHES` (24) | source-verified |
| Executed | Yes | `processValueAddedBatch` and `sellFinishedGoodLot` | source-verified |
| Effective | Partially | costs and revenue post once; lot-selection and expiry-timing gaps remain (FV-01, FV-02) | source-verified |
| Observable/recoverable | Partially | packaging not surfaced (FV-03) | source-verified |
| Settled/durable | Yes | ledger/NAV via `postLedgerEntry`, `scoreFarmRun` (`src/farmbench/engine/scoring.ts:1028`), `detailedNavSync` (`src/farmbench/engine/state/nav.ts:78`), invariants (`src/farmbench/engine/state/invariants.ts:117`) | source-verified |
| Repeatable/economical | Not established | no runtime run executed | historical |

## Stage trace

- Tool/action: batch → Night → sale → dispose, repeated.
- Handler: value-added engine functions.
- Engine mutation: inventory, batches, ledger, cash.
- Scheduler/Night: `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:500-501`).
- Persisted state/invariants: `assertValueAddedState`, `assertHistoryAndGradedLots`.
- Observation/alert: value-added and postharvest alerts.
- Ledger/NAV: transformation cost capitalised into the finished lot; no unposted register-price margin enters NAV (`value-added-processing.ts:807-810`).

## Findings

- **FV-04 (Medium):** `PROCESSING_LINES` prices are in-code with no catalog `processed_*` rows (`value-added-processing.ts:48-54`). The price register is therefore provisional and not buyer-calibrated (VA-06 still open).
- **FV-05 (Low):** several prompt leads are stale against current source: bouquet/wreath/dried-flower lines exist (`value-added-processing.ts:157-195`), flower raw-input ids exist (`228-254`), and the tool passes `packaged`. These are dated-audit leads, not open defects.

## Economic result

Technical support is partial; economic viability is **not established**. A 365-day seed-42 run was not executed, and the committed reference year is unprofitable on seeds 1–3, which says nothing specific about this persona.

**Result: not established (economic), partially functional (technical).**
