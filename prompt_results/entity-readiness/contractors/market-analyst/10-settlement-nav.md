# Stage 10 — Settlement, ledger and NAV

## Question

Does the 50,000 ¢ fee post once through `postLedgerEntry`; do cash and NAV
reflect it at the same tick; does `scoreFarmRun` account for it; does the
persisted signal survive `runTick` and the year boundary; and can any second
path recharge the same report?

## Result

Gate **Settled and durable: pass** (one posting, no second path). Evidence
class: `source-verified`.

### One posting at request

`info-advice.ts` calls:

```
postLedgerEntry(state.ledger, state.clock, `Advice visit: ${source.id}`, [
  { accountId: 'professional_fees', direction: 'debit', amountCents: visitCostCents },
  { accountId: 'cash', direction: 'credit', amountCents: visitCostCents },
])
```

- `cash` is an asset account: balance = decimal = `debitsCents - creditsCents`
  (`ledger.ts#accountBalanceCents`), so crediting cash reduces it by 50,000.
- `professional_fees` is an expense account: debiting increases it by 50,000.
- `finance.cashCents` is immediately rewritten from
  `accountBalanceCents(ledger, 'cash')`, so cash and ledger agree on the same
  tick.
- No `onceKey` is passed; single-posting relies on `adviceRequestKeys` in
  front of the branch (stage 5). The committed test `MA-03` asserts a
  duplicate does not add a posting.
- `advanceAdviceNight` copies `costCents` onto the delivered `PriceSignal` for
  display only; **it does not post a second entry**, and no consumer charges
  again when a signal is read or referenced.

### NAV and scoring

- `scoreFarmRun` (`src/farmbench/engine/scoring.ts`) computes
  `profitCents = terminal.total - opening.total` where `NavBreakdown` includes
  `cash`. The 50,000 ¢ cash credit therefore flows directly into terminal NAV
  and profit at the same tick, with no separate adjustment needed.
- `navCore` includes cash as the first asset; no special analyst asset or
  liability is added, so the fee is not double-counted.
- A signal-led sale adds the bounded price uplift (≤ 1 %) to the sale
  revenue, which reaches cash through `sellSpotLot` /
  `postLedgerEntry` in the sale tool.

### Persistence across runTick and the year boundary

- All analyst state lives on `FarmState.extendedSystems.infoNetwork`
  (`adviceReads`, `pendingAdviceRequests`, `deliveredSignals`,
  `adviceRequestKeys`, `adviceOwnerHoursToday`, `adviceVisits`,
  `lastAdviceYearIndex`, `lastForecastYearIndex/Day`), which is part of the
  snapshot.
- `runTick` (`engines/tick.ts`) runs `assertStateInvariants` by default after
  every tick; the analyst state is validated by
  `invariants-sensing-marketing-water.ts#assertInfoNetworkExtendedState` (reads)
  and `invariants-extra.ts#assertAdviceState` (pending, keys, signals,
  counters).
- Year boundary: `addInfoDays` wraps day 365 → next year day 1;
  `compareInfoDates` compares absolute days, so a request with `dueAt` in the
  new year still resolves. `resetAdviceVisitsForYear` resets `adviceVisits`
  when `lastAdviceYearIndex !== current.yearIndex`.

### Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Fee posts once via `postLedgerEntry` | `info-advice.ts` ledger block | source-verified | pass |
| Cash and NAV agree same tick | `finance.cashCents` rewritten; NAV includes cash | source-verified | pass |
| `scoreFarmRun` accounts for fee | `profitCents = terminal.total - opening.total` | source-verified | pass |
| No second path recharges | `advanceAdviceNight` does not post; no consumer posts | source-verified | pass |
| Persistence across runTick | state on `extendedSystems.infoNetwork` | source-verified | pass |
| Persistence across year boundary | `addInfoDays`, `compareInfoDates`, `resetAdviceVisitsForYear` | source-verified | pass |

## Trace record

- Public tool: `get_advice` (charge), `sell_spot` (uplift).
- Handler: `infoAdviceToolEntries`; consumers.
- Engine mutation: `ledger`, `finance.cashCents`.
- Night caller: `finance-system.ts#advanceAdviceNight`.
- Ledger: `postLedgerEntry` (debit `professional_fees`, credit `cash`).
- Scoring: `scoreFarmRun` / `navCore` include cash.
- Evidence: `source-verified`; no runtime probe.

## Status

Passing.

