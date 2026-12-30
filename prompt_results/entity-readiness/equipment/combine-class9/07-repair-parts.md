# 07 — Repair and parts

## Scope

`repair_machine` quote, NAV net, downtime, express and yard economics, parts
stock and skill gate, and the single-ledger-posting guarantee.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| Quote | `machineRepairQuote` = `dealerRepairQuoteCents` (current-resale basis, express ×1.5) split into `labourCents` (cash) and `partsCents` (inventory), `totalCents` = repairs debit | `engine/machinery.ts#machineRepairQuote`, `#repairQuoteCents`, `#dealerRepairQuoteCents` | source-verified |
| Net NAV | `repairNetNavCents` = `repairValueGainCents` − cost; published full-basis quote is audit-only | `engine/machinery.ts#repairNetNavCents` | source-verified |
| Downtime | `repairDowntimeDays`: base 2 (gain ≤20) else 4; +0 stocked / +2 ordered / +5 peak ordered; −1 express; −1 yard; floor 1 | `engine/machinery.ts#repairDowntimeDays` | source-verified |
| Express | `REPAIR_EXPRESS_MULTIPLIER = 1.5`, one day shorter | same | source-verified |
| Yard | half the dealer cash quote + a stocked `spare-parts` lot; requires a worker with `skill >= 0.5`; charges 4 crew-hours through `updateWorkerDay`; owner-only path exempts skill but gates fatigue | `tools/registry/machinery-repair.ts#repairToolEntry` | source-verified |
| Parts | dealer parts delay uses `partsInStock`; yard needs a lot and consumes one unit; `PARTS_UNAVAILABLE` otherwise | same | source-verified |
| Replay guard | `repairLedgerOnceKey` / `postOnceKeyedLedgerEntry`; a replay returns `ALREADY_SETTLED` before writes | `tools/registry/machinery-repair.ts`, `engine/ledger.ts` | source-verified |
| Posting | repairs debit = parts+labour; cash credit = labour; inventory credit = parts; `assertStateInvariants` after write | same | source-verified |
| Resume | `pausedWorkOrderIdsForMachine` captured, persisted on the job as `repairResumeWorkOrderIds`, resumed by `completeReadyRepairs` | `engine/machinery.ts#pausedWorkOrderIdsForMachine`, `engine/machinery-system.ts#completeReadyRepairs` | source-verified |
| Parts status | `partsStatus` = `in_stock` / `ordered` / `express`; `readyTick` gates work | same | source-verified |

## Findings

- No new defect in the repair/payment chain; C9-01’s used NAV basis also
  propagates into repair quotes for a used unit (same valuation authority).
- C9-11 (Low) same downtime condition caveat as stage 6.

## Status

- Quote, NBV, downtime, express/yard, parts, skill and one-shot posting:
  **source-verified**.
- Runtime: not probed.
