# Gate 7 — Recoverable at real cost

**Verdict: Partially functional (source-verified).** Each principal remedy is reachable and charged once; none restores full value free. Two real gaps: the general treatment course has no direct cash cost (F2), and the uniform spray-residue refusal gate is not wired into any outlet (F1). The shop repair quote basis also diverges from `repair_machine` (F4).

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | `manage_livestock treat` / `drench`; `manage_sprayer clean` / `rinsate`; `repair_machine`, `manage_shop open/complete`; `manage_storage dry`; `plant_field replant`; `cull_livestock` / `remove_perennial_block`; `manage_predation dispose`; `run_residue_test` |
| Registration/availability predicate | As gate 1 (state-gated and phase-gated) |
| Handler | As gate 1 |
| Engine mutation | As gate 2 |
| Scheduler/Night caller | As gate 1 |
| Persisted state | As gate 2 |
| Observation/alert | Alerts in gate 6 disclose the cost and deadline |
| Recovery action | `cleanSprayer` fixed cleanout cost; `disposeRinsate` fixed cost + detection fine; `repairMachine` quote (parts + labour) with express/yards; `dryGrainLot` catalog rate + fuel; `drench` 1,500c; `run_residue_test` 2,500c; `chooseDisposalMethod` per-method fee; treatment `treat` only chore-cap overtime |
| Buyer/disposal gate | Recovery cannot bypass the sale gate: withdrawal, grade, condition and residue are persisted and read by the gates |
| Ledger/NAV settlement | All paid paths call `postLedgerEntry`/`postOnceKeyedLedgerEntry`; repair, drying, rinsate, cleanout, fine, custom work and prevented planting are once-keyed; `assertLedgerBalanced` runs on every posting |
| Exact source symbol(s) | `sprayer-hygiene.ts#cleanSprayer`, `#disposeRinsate`; `machinery.ts#machineRepairQuote`, `#repairNetNavCents`; `shop.ts#openRepairJob`; `drying.ts#estimateDrying`; `livestock-value.ts#removeHeadAndValue`; `perennial-blocks.ts#removeBlock`; `waste-system.ts#chargeWasteDuty`; `herd-work.ts#recordDirectHerdChore` |
| Evidence class | `source-verified` |

## Recovery cost comparison

| Action | Cash / expense | Bounded gain | Residual damage | Verdict |
|---|---|---|---|---|
| `manage_livestock treat` | 0 for the course; chore-overtime only if >4 direct chores/phase | clears mastitis only when `clearsCondition`; withdrawal clock | withdrawal blocks sale 12–30 days; treatment history remains | Partial (F2) |
| `drench` | 1,500c veterinary | health +`round(efficacy×2)`, max 0.95 efficacy | 48-tick withdrawal; resistance risk | Real cost |
| `manage_sprayer clean` | fixed `CLEANOUT_COST_CENTS` | clears that machine residue/per-machine contamination | other machines'/field debits remain; no sale refusal wired | Partial (F1) |
| `repair_machine` | `machineRepairQuote.totalCents` (parts + labour; express 1.5×) | condition gain ≤ 100−condition; resale re-priced | parts/downtime keeps capacity lost; wear history remains | Real cost |
| `manage_shop open` | `repairQuoteCents(fullConditionValue)` | condition gain on completion | same downtime | Divergent basis (F4) |
| `manage_storage dry` | catalog drying rate + fuel | moisture reduction + grade improvement bounded | shrink; heat damage; dried grade persists | Real cost |
| `plant_field replant` | seed/work-order cost | new stand under late planting fitness | lost window and field history persist | Real cost |
| `cull_livestock` / `remove_perennial_block` | book value realisation | removes value/head or block | no value mint; successor prices prior history | Real exit |
| `manage_predation dispose` | per-method fee only when carcass pending | clears disposal care duty | death and liability history remain | Real cost |
| `run_residue_test` | 2,500c + fine | failed lot gets −500 NAV; pass +100 capped | one retest only after withdrawal; second fail terminal | Real cost |

## Anti-double-charge evidence

- `postOnceKeyedLedgerEntry` returns `posted:false` for an existing key; `cleanSprayer` no-ops with cost 0 when already clean; `disposeRinsate` returns `ALREADY_CONTAINED` for same-day replay; `repair_machine` returns `ALREADY_SETTLED`/`REPAIR_ALREADY_PENDING`; `manage_storage` returns `replayed:true`; `completeRepairJob` returns `ALREADY_CONTAINED` for a completed job.
- No recovery path calls a "clear" function that removes persisted residual fields without a cost or a gate.

## Gaps

- **F1 (High):** cleanup recovers one machine/field debit only in state; a contaminated field never refuses a sale, so remediation has no economic consequence at re-sale.
- **F2 (Medium):** `treat` is cash-free for the course.
- **F4 (Medium):** shop repair price basis differs from `repair_machine`.
