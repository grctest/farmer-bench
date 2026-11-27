# Stage 10 — Settlement, ledger, and NAV

## Stage verdict

**Partially functional.** A single analyst visit posts one balanced 50,000¢ entry, refreshes cash from the ledger, survives a tick and the year boundary, and is counted in NAV/scoring. But there is no per-day/topic dedupe, so a second call recharges the same report instead of settling once.

## Persona question

Does the fee post once through `postLedgerEntry`, do cash and NAV reflect it at the same tick, does `scoreFarmRun` count it, does it persist across `runTick`/year boundary, and can a second path recharge the same report?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice source=market_analyst` `info-advice.ts:44-54` | source-verified |
| Registration / availability predicate | phase `*`, single entry `registry.ts:124` | source-verified |
| Handler | cash check `:119-128`; `postLedgerEntry` `:205-224`; cash refresh `:230-233` | source-verified |
| Engine mutation | ledger + finance + hours + visits `:225-252` | source-verified |
| Scheduler / Night caller | `runTick` `tick.ts:80-106`; no advice settlement system; ledger cash invariant `invariants.ts:699-700` | source-verified |
| Persisted state + invariants | `LedgerState` postings `ledger.ts:181-190`; safe-integer postings `:176-177`; cash invariant `invariants.ts:699-700` | source-verified |
| Observation / alert | posting visible as `activity.postings` `observe.ts:1898-1902`; `get_observation` ledger view | source-verified |
| Ledger / NAV settlement | `accountBalanceCents` `ledger.ts:194-211`; `computeNav` reads `finance.cashCents` `scoring.ts:508`; `scoreFarmRun` `:813-835` | source-verified |
| Exact source symbols | `postLedgerEntry`, `accountBalanceCents`, `assertLedgerBalanced`, `computeNav`, `scoreFarmRun` | source-verified |

## Full trace

**Public tool / action / registration.** Unchanged.

**Handler settlement.** After the cash and hour guards (`info-advice.ts:119-141`), the handler calls `postLedgerEntry` (`:208-224`) with `professional_fees` debit 50,000 and `cash` credit 50,000, memo `Advice visit: market_analyst`. `postLedgerEntry` validates balance (`ledger.ts:143-159`), assigns a canonical sequential posting id (`ledger.ts:181-188`) and appends it (`:190`). Because `cash` is an asset, `accountBalanceCents` returns `debits - credits` (`ledger.ts:208-210`), so crediting 50,000 reduces cash by 50,000 while the `professional_fees` expense debit increases by 50,000 — a balanced posting. The handler then sets `finance.cashCents = accountBalanceCents(ledger, 'cash')` (`info-advice.ts:232`), so the ledger is authoritative and the cash invariant (`invariants.ts:699-700`) holds at once. **Pass on single-call settlement.**

**Engine mutation / scheduler.** The new state is committed by `invokeToolCore` (`dispatcher.ts:1439-1511`): `nextState = result.state` is assigned to the session run. `runTick` (`tick.ts:80-106`) later runs systems and asserts invariants; the ledger/cash pair survives because they are ordinary state fields. There is no Night pass specific to advice and no receivable to age — the fee is immediate cash, not a payable.

**Persisted state and invariants.** Ledger postings are canonical state (`ledger.ts:181-190`); `assertSafeInteger` guards account totals (`ledger.ts:176-177`); `assertLedgerBalanced` (`ledger.ts:214`) and the hub check (`invariants.ts:699-700`) guard the pair. `assertStateInvariants` also requires `finance.cashCents` to be a safe integer (`:967-968`). No second ledger path recharges the report unless the agent calls `get_advice` again — but that is exactly MA-03: no day/topic key prevents a second call from posting again.

**Observation/alert.** The posting appears in `Observation.activity.postings` (`observe.ts:1898-1902`) with its memo, so the fee is auditable in the observation stream. The returned envelope also includes `costCents`/`publishedCostCents` (`info-advice.ts:258-259`).

**NAV / scoring.** `computeNav` builds its cash line from `state.finance.cashCents` (`scoring.ts:508`) and `scoreFarmRun` scores terminal NAV on the policy-selected basis (`:813-835`). The 50,000¢ therefore reduces NAV once per call at the same tick as cash. `assertNavBreakdownReconciles` (`scoring.ts` per `lat.md/scoring`) keeps parts summing to the whole. No advice-specific NAV bucket exists or is needed.

## Positive and negative regression scenarios

- **Positive:** From cash C, call `get_advice source=market_analyst` once; assert ledger has one new posting `Advice visit: market_analyst`, `cash = C - 50000`, `accountBalanceCents(ledger,'cash') = finance.cashCents`, `assertLedgerBalanced` passes, NAV decreases by 50,000 at the same tick, and all hold after `runTick` and a year boundary.
- **Negative:** Call it twice in different rounds on the same day; assert two postings and `cash = C - 100000` (the defect). After the fix, the second call must produce no posting and `cash = C - 50000`; an `INSUFFICIENT_FUNDS` attempt must produce a third posting of zero and leave cash/NAV intact.

## Stage findings

MA-03 (High — no per-day/topic dedupe, double-charge), MA-01 (Critical — no decision value to justify the fee). See [findings-and-fixes.md](findings-and-fixes.md).
