# Stage 10 - Settlement, ledger and NAV

**Result: Fully functional for the fee posting; Partially functional for
durability.** The 50,000c fee posts exactly once through `postLedgerEntry` as a
balanced `professional_fees`/`cash` entry, cash is recomputed from the same
journal, NAV moves with cash in the same tick, and `scoreFarmRun` prices the
expense through its cash mark. The only recharge path is the dedupe-key eviction
in MA-103, not a second settlement path.

## Evidence matrix

| # | Claim | Evidence class | Anchor | Verdict |
|---|---|---|---|---|
| 10.1 | The fee posts through `postLedgerEntry` as debit `professional_fees` / credit `cash`, balanced, and cash is set from `accountBalanceCents(ledger, 'cash')`. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 628-647, 686-690; `src/farmbench/engine/ledger.ts` line 117, `#postLedgerEntry` line 150, `#accountBalanceCents` line 418 | Pass |
| 10.2 | Cash and the ledger cannot diverge: the invariant hub requires `accountBalanceCents(state.ledger, 'cash') === state.finance.cashCents`. | source-verified | `src/farmbench/engine/state/invariants.ts` lines 247-251, 1235 | Pass |
| 10.3 | NAV reflects the fee in the same tick: `computeNav` marks `cash: state.finance.cashCents`, and the 50,000c expense has no offsetting asset. | source-verified | `src/farmbench/engine/scoring.ts` line 839, `#computeNav` line 1032 | Pass |
| 10.4 | `scoreFarmRun` scores opening against terminal NAV, so the fee reduces `profitCents` by 50,000c (or the waived 0). No advice bucket is added to NAV. | source-verified | `src/farmbench/engine/scoring.ts#scoreFarmRun` lines 1291-1367 | Pass |
| 10.5 | The ledger, the pending request and the delivered signal survive `runTick` and the year boundary (plain state fields; dates wrap via `addInfoDays`). | source-verified | `src/farmbench/engine/tick.ts#runTick` lines 83-120; `src/farmbench/engine/state/invariants.ts`; `src/farmbench/engine/market-advice.ts` lines 355-482 | Pass |
| 10.6 | No second settlement path recharges the same report: reading a signal or a retained read is free, and Night delivery posts nothing. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 291-344; `src/farmbench/engine/market-advice.ts#advanceAdviceNight` lines 355-482 | Pass |
| 10.7 | The dedupe key can be evicted while the same source/topic is re-bought, re-posting the fee for the same information (MA-103). | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 481-487, 707-710 | Fail (MA-103, High) |
| 10.8 | The signal itself is not a NAV asset and carries no receivable; it is an expensed input. This is consistent (no double count) and means an unused signal leaves only the sunk fee. | source-verified | `src/farmbench/engine/scoring.ts#computeNav`; no advice bucket in `NAV_BUCKET_BASES` | Pass |
| 10.9 | The subscription waiver posts no ledger entry (the `visitCostCents <= 0` branch keeps the ledger), so a waived read cannot mint a credit. | source-verified | `src/farmbench/tools/registry/info-advice.ts` lines 628-631; committed test `tests/market-advice-settlement.test.ts` lines 382-415 | Pass |

## Full trace

1. **Public surface.** `get_advice` (fee), `sell_spot`/basis/HTA (use).
2. **Registration/availability.** As stage 1.
3. **Handler.** Computes `visitCostCents`, posts the ledger entry, then charges
   hours and persists the info state.
4. **Engine mutation.** `ledger.postings` grows by one balanced entry; `cash`
   falls; the signal is stored separately.
5. **Scheduler/Night caller.** Delivery writes only info state, no ledger.
6. **Persisted state and invariants.** The hub's cash/ledger equality and the
   ledger balance assertion run on the next validated tick.
7. **Observation/alert.** `costCents`, `publishedCostCents`, `subscriptionWaiver`.
8. **Ledger/NAV settlement.** Cash -50,000, professional-fee expense +50,000;
   NAV -50,000; `scoreFarmRun.profitCents` -50,000.
9. **Repeat.** Each distinct day/topic/crop posts again; a fresh signal has no
   once-key so it can be reused for several sales within its window.

## Findings in this stage

- **MA-103 (High)** - the only recharge path, via key eviction.

## Gate summary

| Gate | Verdict |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass |
| Effective | Pass (cash and NAV move) |
| Observable and recoverable | Pass |
| Settled and durable | Pass for the fee; Partial for dedupe durability |
| Repeatable and economical | Partial |

## Stage verdict

Fully functional for settlement: one balanced posting, one cash mark, one NAV
effect, no mint and no second charge path. Dedupe durability is the caveat
(MA-103).

Runtime status: **not re-probed** - no dispatcher probe, test run or live provider was authorized.
