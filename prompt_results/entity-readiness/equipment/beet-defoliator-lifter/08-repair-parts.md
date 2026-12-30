# 8. Repair and parts

## Scope

`repairQuoteCents` prices parts at 0/5 peak-season/2 baseline, `repairDowntimeDays` at 2 or 4 days, express at 1.5× and yard repair at half cash with skill ≥0.5 and 4 crew-hours. `repairToolEntries` exposes full, express and yard paths with an exact schema, a rejected quote consumes nothing, and restored condition and hours match the quote when the set returns to the field.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| Quote formula | `repairQuoteCents` (`engine/machinery.ts` 1090) = round(resaleValue × gain / 100), ×1.5 when express | source-verified | Pass — `dealerRepairQuoteCents` prices on the carrying-value scale |
| Downtime | `repairDowntimeDays` (`engine/machinery.ts` 1059): base 2 (gain ≤ 20) or 4, + `repairPartsDelayDays` (stocked 0 / peak 5 / baseline 2), −1 express, −1 yard, floor 1 | source-verified | Pass — the 2/4 base is present and every modifier is wired |
| Express premium | `REPAIR_EXPRESS_MULTIPLIER = 1.5` | source-verified | Pass |
| Yard half-cash + skill gate + 4 crew-hours | `REPAIR_YARD_LABOUR_HOURS = 4` (`tools/registry/machinery-repair.ts` 40); skill `< 0.5` refused (179, 225); yard quote halved | source-verified | Pass — the yard path consumes 4 worker hours and fails closed without a qualified worker |
| Exact schema | `repairToolEntries` (`tools/registry/machinery-repair.ts` 57) — TypeBox schema with `machineId` required, `conditionGain`, `vendor` (`dealer` \| `yard`), `workerId`, `express` | source-verified | Pass — `additionalProperties: false`; the handler cannot be fed caller prices |
| Rejected quote consumes nothing | handler validates before any ledger write; `outOfService`/`conditionGainApplied === 0` guard returns state unchanged | source-verified | Pass |
| Restored condition and hours match the quote | handler sets `condition = min(100, condition + gain)`, `outOfService: false`, `readyTick` after downtime | source-verified | Pass — the repair result is a transient `outOfService` with `readyTick`; on completion the machine returns with the stated condition |
| One-shot settlement | `repairLedgerOnceKey` + `hasLedgerOnceKey` prevents a double debit for the same job | source-verified | Pass |
| Repair is priced from the current NAV, not full-condition | `dealerRepairQuoteCents` reads `resaleValueCents` | source-verified | Pass — no mint (quote is bounded to the NAV uplift) |

## End-to-end trace

- **Public tool/action**: `repair_machine` (`action: 'repair'`), `get_machinery_status` (shows `outOfService`, ready day).
- **Schema**: see above.
- **Handler**: `repairToolEntries` 57.
- **Engine mutation**: `repairMachine` sets condition, `outOfService`, `readyTick`; `postOnceKeyedLedgerEntry` posts the cash.
- **Scheduler/Night**: `completeReadyRepairs` in `createMachinerySystem` clears `outOfService` at `readyTick`.
- **Persisted state**: `machine.condition`, `machine.outOfService`, `machine.readyTick`, ledger once-keys.
- **Observation/alert**: `get_machinery_status` (`outOfService`), repair acknowledgement in the tool response.
- **Ledger/NAV**: `repair` debit (cash credit); condition gain raises `resaleValueCents`.
- **Invariants**: `assertStateInvariants` after invoke and at tick close.
- **Exact source symbols**: `repairQuoteCents`, `repairDowntimeDays`, `repairPartsDelayDays`, `dealerRepairQuoteCents`, `REPAIR_EXPRESS_MULTIPLIER`, `REPAIR_YARD_LABOUR_HOURS`, `repairToolEntries`.

## Verdict

**Fully functional.** All three repair paths (dealer, express, yard) are exposed with a closed schema, priced from persisted condition, one-shot settled, and the restored condition matches the quote.
