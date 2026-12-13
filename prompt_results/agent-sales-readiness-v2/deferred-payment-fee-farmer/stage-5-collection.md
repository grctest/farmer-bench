# Stage 5 - Collection

Question: does the Night pass move the receivable to cash on the due day exactly once, and
does a withdrawn or rebooked sale fail closed?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Caller | market system tick | `settleDueForwardContracts(next, clock, grainHandling)` on every phase | `src/farmbench/engine/market-system.ts:551` |
| Phase gate | collection | `postingClock.phase === 'evening'` | `src/farmbench/engine/marketing-contracts.ts:845-849` |
| Due filter | collection | `paymentYearIndex < year` or (`==` and `paymentDay <= day`) | `src/farmbench/engine/marketing-contracts.ts:847-854` |
| Cash posting | collection | cash debit `paidCents`, receivables credit `receivableCents` | `src/farmbench/engine/marketing-contracts.ts:860-892` |
| Once-only | contract update | `receivableCents: 0`, status `settled` | `src/farmbench/engine/marketing-contracts.ts:894-915` |
| Invariant | state | settled requires delivered == quantity, receivable 0 | `src/farmbench/engine/state/invariants.ts:1690-1731` |
| Alert | observation | `contract:payment:<id>` with receivable | `src/farmbench/engine/observe-alerts.ts:562-575` |
| Withdrawn/cancelled | contract status | cancel path for open contracts | `src/farmbench/engine/marketing-contracts.ts` (`contractCancelOutcome`); `src/farmbench/tools/registry/markets.ts` |
| Rebooked sale | contract id | id derived from year/day/sequence | `src/farmbench/engine/marketing-contracts.ts:665-668` |

## What works

- Collection runs automatically every day (market system tick) in the Evening phase and pays any receivable whose payment date is due or past, including a prior-year payment (`marketing-contracts.ts:845-854`). An agent cannot miss the day by forgetting a tool.
- The posting is complete and balanced: cash gets the amount net of any haircut, `marketing` absorbs the haircut, `receivables` is credited in full, and the contract is zeroed in the same update
  (`marketing-contracts.ts:860-915`). Re-running the tick pays nothing because `receivableCents` is 0.
- The alert feed publishes the collection date and amount while the contract is `pending_payment` (`observe-alerts.ts:562-575`).
- The state invariant enforces the settled shape (`receivableCents === 0`), so a corrupt rebooked receivable fails validation rather than double-paying.

## What is broken or missing

- **Collection is in the Evening market tick, not the Night pass.** The prompt and `lat.md` describe Night settlement; the code gates on `phase === 'evening'`
  (`marketing-contracts.ts:845-849`, caller `market-system.ts:551`). Functionally it still runs once per day, but the documented phase and the posting order are wrong, which matters for an agent that reasons about when cash arrives.
- **No storage fee is deducted at collection** (stage 2): the cash line is `receivable - default haircut` only.
- **No default handling is reachable** (stage 4), so the collection path never exercises its haircut branch in a real run.
- **A cancelled/withdrawn contract is not a collection concern but is not reconciled either.** The cancel path operates on `open` contracts (`contractCancelOutcome`); once delivered and `pending_payment`, there is no withdrawal tool, so "withdrawn sale fails closed" is only half-covered: the sale cannot be withdrawn after delivery, and the receivable always collects. That is safe but means the agent has no way to stop a bad deferred payment after delivery.
- **The contract readout keeps released/collected markers.** After collection the contract is `settled` with receivable 0; the pledge/lien or default markers (if any) remain in `applications` indefinitely (see prompt 71).

## Verdict for this stage

Partially functional: collection is once-only and automatic with a balanced posting, but it runs in Evening rather than Night, deducts no storage fee, and the default branch is unreachable.

## Fixes

1. Move the deferred-payment collection into the documented Night pass (or correct the docs and phase order), keeping the once-only contract update.
2. Deduct `deferredPayStorageFeeCents` at collection (or recognition) and show it as its own settlement line.
3. Add the buyer-default writer (stage 4) so the haircut branch is live.
4. Document that a delivered deferred-pay contract cannot be withdrawn; if withdrawal is intended, add a tool that reverts the receivable and the delivered sale.

## Regression scenarios

- Positive: a receivable due day 290 is paid once on day 290 Evening/Night, cash equals receivable minus fee, and a second tick pays nothing.
- Negative: a contract whose payment day is in the next year collects at the next year's start, not early; a settled contract cannot be re-collected or rebooked.
