# Stage 4 — Repair jobs (maintenance-shop farmer)

**Stage verdict: Partially functional.** Jobs enforce parts/bay/cash gates, unique ids, downtime and condition mutation, and complete idempotently. The prompt's `repairQuoteCents` symbol is absent; the current authority is `dealerRepairQuoteCents`/`machineSaleQuoteCents`.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_shop action=open\|complete` | job id, machine id, parts | `shopToolEntries` :22 | `openRepairJob` `src/farmbench/engine/shop.ts:233`, `completeRepairJob` :330 | `readyTickAfterDays` (`machinery.ts:923`) sets ready tick; inventory/cash ledger posts | early/duplicate completion rejected; `shopAlerts` job-ready notices | source-verified |
| `repair_machine vendor=dealer\|yard` | vendor, machine id | `repairToolEntries` `src/farmbench/tools/registry/machinery-repair.ts:41` | dealer/yard quote from engine state; downtime from `repairDowntimeDays` (`machinery.ts:824`) | `createMachinerySystem` Night return-to-service | out-of-service state surfaced in status | source-verified |
| `dealerRepairQuoteCents`, `machineSaleQuoteCents` | engine helpers | `machinery.ts:875,1511` | catalog/state-derived quotes | — | quote echoed vs caller price ignored | source-verified |

## Complete trace

`openRepairJob` gates on bay hours (`DEFAULT_SHOP_BAY_HOURS`, `src/farmbench/engine/shop.ts:35`), on-hand parts (`onHandParts`) and cash, and generates a canonical unique job id. `completeRepairJob` rejects early or duplicate completion and applies a condition gain with a single ledger posting. `repairDowntimeDays` folds part availability, peak/express flags and vendor into the downtime length; `readyTickAfterDays` converts that to a tick so the Night system can return the machine to service. No hidden auto-resume: a paused work order stays paused until `activate_work_order` re-derives capability.

`repairQuoteCents` (prompt-cited at `machinery.ts#repairQuoteCents`) is **absent** in current source; shop-versus-dealer economics are now expressed by `dealerRepairQuoteCents` and `machineSaleQuoteCents`. This is a stale citation, recorded as MSH-13 rather than treated as a live defect.

## Findings raised in this stage

- **MSH-13 (Low, documentation):** absent `repairQuoteCents` symbol; re-point audits and any consumer to the current quote helpers.
