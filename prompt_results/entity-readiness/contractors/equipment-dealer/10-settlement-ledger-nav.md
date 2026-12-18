# Stage 10 - Settlement, ledger and NAV

Fixed evidence parameters: seed `farmbench-audit-equipment-dealer-01`, ruleset `realism_v1` (difficulty `standard`, observability `full`), opening `buildStartingState`, horizon 365 days / 1,460 ticks. Source-only; runtime **not re-probed**. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Scope

Do quotes, purchases, fees and loan disbursements post once through `postLedgerEntry`? Do cash and NAV reflect them on the same tick? Does `scoreFarmRun` count the acquired asset and the loan liability? Does it persist across `runTick` and the year boundary without a second path recharging the same order?

## Evidence matrix

| Seam | Public tool/action and exact schema | Registration and availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Purchase posting | `buy_machine` | `M/A/E` | one `applyEffects` post: `equipment` debit / `cash` credit `costCents`; then `buyMachine(..., {cashAlreadyPosted:true})` appends the machine and records tax basis | none | `ledger`, `finance.cashCents = accountBalanceCents(ledger,'cash')` | result machine + `purchasePriceCents` | asset and cash move together | `src/farmbench/tools/registry/machinery.ts#buy_machine` (1250-1280), `src/farmbench/engine/equipment-acquisition.ts#buyMachine` (48-75) | source-verified |
| Loan disbursement | `buy_machine { financed:true }` | `M/A/E` | `issueTermLoan` posts `cash` debit / `term_loan` credit and appends the loan; then the purchase posting debits cash | Night `interestAccrualNight` | `TermLoanState`; ledger term_loan must equal loan balances | `financing` result | balanced | `src/farmbench/engine/finance.ts#issueTermLoan` (435-496), `src/farmbench/engine/state/invariants.ts#assertLedger` (1262-1270) | source-verified (committed-artifact: ED-01) |
| Repairs post once | `repair_machine` | `M/A/E` | `postOnceKeyedLedgerEntry` with `repairLedgerOnceKey(machineId, job:condition:gain)`; `ALREADY_SETTLED` on replay | Night completion | once-key in the journal | `settlementKey` | repairs debit = parts + labour; cash credit = labour; inventory credit = parts | `src/farmbench/tools/registry/machinery-repair.ts#repair_machine` (321-334, 415-448), `src/farmbench/engine/ledger.ts#repairLedgerOnceKey` | source-verified |
| Failed-sale fee once | `settle_machine_auction` | `M/A/E` | fee posted only when `relistCostCents` is absent, then stamped; relist posts nothing | none | `machineAuctions[].relistCostCents` | `relistFeeCents`, `relistCostCents` | cash -7,500 once | `src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction` (234-290) | source-verified (committed-artifact: `tests/dealer-quote.test.ts`) |
| Cash/NAV same tick | dispatcher + scoring | n/a | the tool returns the posted state; `computeNav` reads it immediately | n/a | `assertStateInvariants` before commit | `get_nav_breakdown` reads the same state | `finance.cashCents` equals ledger cash | `src/farmbench/engine/effects.ts#applyEffect` (120-141), `src/farmbench/engine/state/invariants.ts#assertLedger` (1232-1271) | source-verified |
| Scoring counts asset and liability | `scoreFarmRun` | n/a | `collectRawSum` adds `machine.resaleValueCents` (machinery bucket) and `termLoanDebt` for non-land-mortgage loans; `assembleNav` subtracts `sums.debt`; both holding and forced bases are returned | n/a | n/a | `get_nav_breakdown` | NAV includes both | `src/farmbench/engine/scoring.ts#scoreFarmRun` (1291), `#collectRawSums` (780-783, 829-834), `#assembleNav` (949-971), `#computeNav` (1032) | source-verified |
| Year boundary | `runTick` / info dates | n/a | machine dates and loan due dates are absolute ordinals (`dayOrdinal`, `creditAbsoluteDay`); info expiry wraps with `addInfoDays` | clock system | persistence schema keeps the fields | delivery/interest notices | interest continues across years | `src/farmbench/engine/tick.ts#runTick` (83-120), `src/farmbench/engine/machinery.ts#dayOrdinal` (687-696) | source-verified |
| No second recharge | sale/cancel/auction | `M/A/E` | `sell_machine` closes auction listings; `settle` refuses a machine that left; cancel removes machine and loan behind a marker; duplicate guards stop a second purchase of the same model | n/a | order marker, purchase sequence, auction status | specific codes | no double posting found | `src/farmbench/tools/registry/machinery-auction.ts#closeMachineAuctionListings` (522-541), `src/farmbench/tools/registry/machinery.ts` (963-969) | source-verified |
| NAV basis consistency | machinery valuation | n/a | new machines carry `costCents`, used machines carry the appraisal mark; the first wear tick re-bases both | Night wear | `resaleValueCents` | status | NAV path-dependent | `src/farmbench/tools/registry/machinery.ts#buy_machine` (1162-1196), `src/farmbench/engine/machinery.ts#applyMachineWear` (265-295) | source-verified (EQD-02) |

## Full trace

1. A purchase posts one balanced entry through `applyEffects` -> `postLedgerEntry`, which updates `finance.cashCents` from the ledger in the same write. When financed, `issueTermLoan` posts the cash/liability pair first, so the cash check sees the loan proceeds.
2. Repairs are once-keyed; the failed-sale fee is stamped on the listing; loans are id per machine/purchase sequence. Replays cannot post twice.
3. `scoreFarmRun` reads `machine.resaleValueCents` as an asset and `termLoanDebt` as a liability, so the acquired machine and the dealer loan both enter NAV on the same state the tool returned.
4. Dates are absolute ordinals, so delivery and loan maturity survive the year boundary; interest accrues nightly and the balance compounds.
5. The one NAV inconsistency is basis: a new machine is carried at cost until its first wear tick, a used machine at the appraisal immediately (EQD-02).

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | **Pass** | NAV breakdown and finance tools expose the buckets. |
| Reachable | **Pass** | n/a. |
| Executed | **Pass (source-verified)** | Real postings. |
| Effective | **Partial** | Posts once and scores, but the machinery basis is path-dependent. |
| Observable/recoverable | **Pass** | Ledger/NAV reads and specific rejections. |
| Settled/durable | **Pass (source-verified)** | Balanced, once-keyed, year-boundary safe. |
| Repeatable/economical | **Partial** | See stage 12. |

## Findings touched

- EQD-02 (High): machinery NAV basis.
- EQD-06 (Medium): cancel reversal after repayment.
- EQD-13 (Low): fee account.

## Verdict

**Partial** (source-verified). Settlement is single-posted and NAV counts both asset and liability; the machinery valuation basis is the material defect. No runtime claim is made.
