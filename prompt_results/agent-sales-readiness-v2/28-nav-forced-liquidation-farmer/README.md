# NAV and forced liquidation — agent-readiness audit

Lens: book-value buckets and bankruptcy haircuts must agree with what sales actually realize.
Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live
model provider).

**Verdict: READY-WITH-GAPS.** NAV and forced NAV are one parameterized fold over real asset sums,
and the score always carries both marks. Gaps: some forced-liquidation buckets have no sale outlet
(growing crops, perennial stands, environmental quality) so their haircuts are policy marks rather
than realizable proceeds, and a completed run is ranked on the holding basis, where the forced
haircuts never apply.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | NAV components and both bases are published. |
| 2 | Raw buckets | [02-raw-buckets.md](02-raw-buckets.md) | `collectRawSums` is one pass over real assets. |
| 3 | Growing/perennial | [03-growing-and-perennial.md](03-growing-and-perennial.md) | Marks enter NAV; stand itself is unsaleable. |
| 4 | Ecosystem value | [04-ecosystem-value.md](04-ecosystem-value.md) | Verified unsettled credits net of fee; full-price outlet. |
| 5 | Forced liquidation | [05-forced-liquidation.md](05-forced-liquidation.md) | Haircut table applied once per bucket. |
| 6 | NAV agreement | [06-nav-agreement.md](06-nav-agreement.md) | Same fold, two tables; both marks always carried. |
| 7 | Outcome | [07-outcome.md](07-outcome.md) | Completed→holding, bankrupt→forced; both rankable. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Haircut vs realized price differ per bucket. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
