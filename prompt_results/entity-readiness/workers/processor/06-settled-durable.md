# Stage 6 — Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

**Verdict:** Pass. Evidence class: source-verified (no runtime re-probe).

## Settlement evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Receivable recognized at send, once-keyed | `markets.ts:1891–1901` builds `item` with `id: 'PROC-<year>-<day>-<scheduled.length+1>'`, `kind:'processing'`, `amountCents: certifiedPayoutCents`, `dueDay`, `dueYearIndex` (handles day>365 rollover) | source-verified |
| Ledger posts once at send | `markets.ts:1902–1913` `postLedgerEntry(settledState.ledger, …, livestockSaleBookValueEntries(removal.valueRemovedCents,{proceedsCents: certifiedPayoutCents, proceedsAccountId:'receivables'}))`; cash mirror `accountBalanceCents(ledger,'cash')` (1933–1936) | source-verified |
| Night collects the dated receivable | `market-system.ts#settleDueProcessing` (1124–1133) filters `kind==='processing'` whose absolute due tick ≤ now; `#settleProcessingItems` (1136–1169) posts debit `cash` / credit `receivables` and removes the item; called only at `phase==='night'` (549–550) | source-verified |
| Head/inventory value conserved | `livestock-value.ts#removeHeadAndValue` caps write-down at book value, forces zero value at zero head, throws unless `valueRemoved + remaining === startingValue` (`scoring.md#Settlement trust boundaries` cross-link) | source-verified |
| Reputation survives the tick | `tick.ts#runTick` (98–119) advances phase, runs all systems, `assertSummaryInvariants` always + `assertStateInvariants` under validate; `state/invariants.ts:60,194` calls `assertReputation` | source-verified |
| Reputation bounds enforced | `state/invariants-community.ts#assertReputation` (200–232): integer score 0..100, safe-int defaults/violations/year/day, reason string | source-verified |
| NAV includes the receivable | `scoring.ts#computeDetailedNav` reads `pricers.accountBalance(state,'receivables')` (811) into the breakdown (849, 901, 960, 983); `computeNav` (1032+); `deferredSaleClawbackCents` (1597) discounts deferred receivables on the forced basis | source-verified |
| Year boundary | `markets.ts:1893,1896–1897` writes `dueDay-365` and `dueYearIndex+1` when the slot day crosses 365; `market-system.ts:1125,1129` compares absolute `yearIndex*365+day` | source-verified |
| Scoring includes reputation assets/liabilities | By design reputation itself is **not** a NAV asset (`reputation.ts` header lines 1–5: "Nothing here is valued into NAV; it only changes prices, terms and access"); the priced consequence (receivable → cash) is in NAV; neighbour standing is a signed NAV bucket (`scoring.ts#environmentalQualityBreakdown`) — processor score is deliberately not | source-verified |

## Complete trace

- **Public tool/action:** `send_to_processing(process)`.
- **Exact schema / registration / availability:** `01-exposed.md`.
- **Handler:** `markets.ts#marketsToolEntries` order 66 invoke; receivable + ledger at 1891–1913; reputation write at 1915–1919.
- **Engine mutation:** head/value removal, receivable, ledger post, welfare reputation.
- **Scheduler/Night caller:** `market-system.ts#settleDueProcessing` at night → `#settleProcessingItems`.
- **Persisted state / invariants:** `state.scheduled`, `state.ledger`, `state.finance.cashCents`, `state.reputation.counterparties`, `extendedSystems.processorSlotLedger`; `assertReputation` + `assertSummaryInvariants` + `assertStateInvariants`.
- **Observation / alert:** `get_processor_queue`, Night notices; `buyerTerms` standing read.
- **Ledger/NAV:** receivable at par in holding basis, clipped by `deferredSaleClawbackCents` on forced basis.
- **Evidence class:** source-verified; no runtime re-probe of snapshots.

## Assessment

Pass on design/current source: posting is once-keyed, the Night settlement has a live caller, value is conserved, reputation is bounded and validated every tick, and the receivable reaches NAV. The prompt's "Resolved since prior audit" item — `send_to_processing` books a dated receivable collected on the agreed pickup day — holds in current source.
