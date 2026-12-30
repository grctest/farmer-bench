# Stage 8 — Repair and parts

**Verdict: functional in source.**

Evidence class: **source-verified**. No runtime probe was run.

## Evidence matrix

| Gate | Observation | Source symbol | Class |
|---|---|---|---|
| Downtime | `repairDowntimeDays` base 2 (gain ≤ 20) or 4, + parts delay, −1 express, −1 yard, floored at 1 day | `src/farmbench/engine/machinery.ts#repairDowntimeDays` | source-verified |
| Parts delay | `repairPartsDelayDays`: 0 in stock, 5 in peak season, 2 baseline | `src/farmbench/engine/machinery.ts#repairPartsDelayDays` | source-verified |
| Quote | `repairQuoteCents` = `round(resale × gain/100)`, ×1.5 express; `dealerRepairQuoteCents` prices from the realistic resale basis (leased uses condition basis) | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#dealerRepairQuoteCents` | source-verified |
| Yard path | Yard repair halves labour, adds the stocked parts cost, requires the employed worker's skill ≥ 0.5 and charges 4 crew-hours | `src/farmbench/tools/registry/machinery-repair.ts`, `#REPAIR_YARD_LABOUR_HOURS` | source-verified |
| Tool surface | `repair_machine` exposes vendor (`dealer`/`yard`), `express`, `workerId`; closed schema | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | source-verified |
| No double charge | A live repair claim owns the machine until its ready tick; a replayed settlement key returns without re-posting | `src/farmbench/tools/registry/machinery-repair.ts`, `src/farmbench/engine/ledger.ts#repairLedgerOnceKey` | source-verified |
| Resume | `repairResumeWorkOrderIds` persists the paused operator-held orders and the completion pass resumes exactly them | `src/farmbench/tools/registry/machinery-repair.ts`, `src/farmbench/engine/machinery-system.ts` | source-verified |
| Restoration | `repairMachine` restores `condition` by the quoted gain; the repaired unit returns at the quoted condition and downtime | `src/farmbench/engine/machinery.ts#repairMachine` | source-verified |
| Rejected quote | Missing worker/skill/parts returns a specific rejection before any ledger line; nothing is consumed | `src/farmbench/tools/registry/machinery-repair.ts` | source-verified |

## Trace

- **Handler → engine:** `repair_machine` resolves the machine, builds
  `machineRepairQuote`, rejects a live claim, posts `parts + labour` to `repairs`
  (cash leg `labour`, inventory leg `parts` at the yard), writes
  `outOfService`/`readyTick` and the resume list.
- **Night completion:** `createMachinerySystem` resumes exactly the persisted
  `repairResumeWorkOrderIds` when the job completes.
- **Persisted state:** `condition`, `outOfService`, `readyTick`, `repairTimeDays`,
  `repairVendor`, `lastRepairKey`, `repairResumeWorkOrderIds`.
- **Observation:** paused work order text names `repair_machine`; machine
  observation publishes `readyTick`.

## Notes

- The quoted cash equals `partsCents + labourCents`, and the same record prices
  both the displayed quote and the ledger posting, so quote and debit cannot drift.
- A rejected quote (no parts, low skill, no operator) returns a specific code and
  leaves state unchanged.