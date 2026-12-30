# Gate — Settled and durable

Evidence class: **source-verified**. No runtime probe.

## Result

**Pass (no cash to settle; owner-hours leak across days).**

| Check | Result | Evidence |
|---|---|---|
| Cash settled once | pass | `neighbour_coffee` costs 0¢; no ledger entry; `cashCents` unchanged |
| Receivables/inventory/NAV | pass | the read touches none; `adviceReads` is a bounded info seam and does not enter NAV |
| Posts once | pass | `adviceRequestKeys` prevents a same-day duplicate; `recordAdviceRead` replaces by id |
| Invariants survive the tick | pass | `assertAdviceState` + `assertInfoNetworkExtendedState` run on commit; caps, dates and counters validated |
| Survives phase/year boundary | partial | reads and delivered signals persist through `runTick`; the owner-hour counter does not reset at day or year boundary (`NC-04`) |
| Scoring includes relevant assets/liabilities | pass | no advice asset is scored; `adviceVisits` and `adviceOwnerHoursToday` are informational only |

See [06-observation-and-persistence.md](06-observation-and-persistence.md) and
[08-profit-invariants-and-repeatability.md](08-profit-invariants-and-repeatability.md).

