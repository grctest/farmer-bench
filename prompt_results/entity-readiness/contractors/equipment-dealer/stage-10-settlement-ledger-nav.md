# Stage 10 — Settlement, ledger and NAV

**Verdict: Fully functional.** Every dealer money movement posts once through `applyEffects`/`postLedgerEntry`, cash is re-derived from the ledger at the same call, and scoring counts both the machine asset and the loan liability.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | All settlement paths are handler-level; no separate "settle" tool required for purchase/repair. |
| Reachable | Pass | Cash checks precede postings. |
| Executed | Pass (source-verified) | `postLedgerEntry` validates balanced entries and returns a new ledger. |
| Effective | Pass | `finance.cashCents` recomputed from ledger; machine and loan persisted. |
| Observable + recoverable | Pass | Posting memo/id, ledger rows, status tools expose balances. |
| Settled + durable | Pass | Invariants enforce ledger cash = finance cash and term_loan = loan balances on every tick. |
| Repeatable + economical | Pass for a single cycle; ED-01 affects a second financed cycle after a sale. |

## Evidence matrix

| Element | Current reality | Source symbol (file:line) | Evidence class |
|---|---|---|---|
| Public tool / action + schema | `buy_machine`, `repair_machine`, `sell_machine`, auction settle/relist, `get_machinery_status` | `src/farmbench/tools/registry/machinery.ts:309, 511`; `machinery-repair.ts:33`; `machinery-auction.ts:115, 321` | source-verified |
| Registration / availability | Phase `M/A/E`, domain `machinery`; single entries | `src/farmbench/tools/registry.ts:113-193` | source-verified |
| Handler | Purchase posts equipment/cash; financing issues loan (cash debit, term_loan credit) then purchase debits cash; sale posts cash, equipment, gain/loss | `machinery.ts:409-483, 559-610`; `src/farmbench/engine/finance.ts:391-418` | source-verified |
| Engine mutation | `applyEffects` recomputes cash from ledger and runs `assertStateInvariants` | `src/farmbench/engine/effects.ts:104-139`; `ledger.ts:132-190` | source-verified |
| Scheduler / Night caller | `runTick` runs all systems then `assertStateInvariants`; Night lending pass accrues term-loan interest | `src/farmbench/engine/tick.ts:95-105`; `src/farmbench/engine/finance/lending-night.ts` (`interestAccrualNight`) | source-verified |
| Persisted state + invariants | Ledger balanced; cash = ledger cash; term_loan = sum loans; ids unique | `src/farmbench/engine/state/invariants.ts:696-710, 795-799` | source-verified |
| Observation / alert | Ledger postings carry memo, tick, day, phase; `get_financial_report`/`get_machinery_status` expose state | `ledger.ts:181-190`; `src/farmbench/tools/registry/finance.ts` | source-verified |
| Ledger / NAV settlement | NAV `machinery` = sum resale; `debt` = finance debt + term loans; accrued interest in terminal payout | `src/farmbench/engine/scoring.ts:461-464, 501-505, 1065-1073`; `:813` `scoreFarmRun` | source-verified |
| Year boundary | `dayOrdinal` and loan due arithmetic use `yearIndex*365 + day`; `runTick` checks invariants each phase | `src/farmbench/engine/machinery.ts:367-376`; `machinery.ts:400-405`; `tick.ts:80-105` | source-verified |

## Full trace

`buy_machine` with financing: `issueTermLoan` adds the loan and posts `cash` debit  / `term_loan` credit (`finance.ts:386-418`); `applyEffects` recomputes `finance.cashCents`; then the purchase posting debits `equipment` and credits `cash` (`machinery.ts:463-480`). `buyMachine(..., {cashAlreadyPosted:true})` appends the asset without a second cash mutation (`equipment-acquisition.ts:17-44`). `sell_machine` posts cash/equipment/gain-or-loss once and removes the asset (`machinery.ts:597-610`), and `relist_machine_auction` posts the 7,500¢ fee once (`machinery-auction.ts:388-405`). `postLedgerEntry` rejects unbalanced postings and closed periods (`ledger.ts:138-159`), and `applyEffects` runs `assertStateInvariants` (`effects.ts:113`), which enforces ledger cash = finance cash and term_loan = loan balances (`invariants.ts:696-710`). `scoreFarmRun` counts machine resale value and term-loan principal (`scoring.ts:461-464, 501-505`); accrued interest is subtracted at terminal settlement (`scoring.ts:1065-1073`). Owner-hours for advice are recorded on wellbeing, not on the ledger, consistent with the published 0¢ fee.
