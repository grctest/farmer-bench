# Stage 1 — Standing contract

Does `standingRating` compute a published advisor standing band from observable behavior?

**No - it computes the farm's own credit standing, not an advisor's.**

`standingRating({cashCents, debtCents, operatingLineCents})` returns
`good | watch | poor`:

- `poor` when cash < -200,000 cents or debt exceeds the operating line;
- `watch` when cash < 0 or any debt exists;
- `good` otherwise.

(`engine/advisories.ts:38-51`.)

It is derived purely from the farm's finance fields - all observable to the agent through
`get_finance_status`/the observation - and it takes no advisor identity, no advice outcome
and no trust history. There is no per-advisor standing record anywhere in state: the module
header calls it "counterparty standing ... derived from the farm's own credit posture"
(`advisories.ts:1-6`), and `get_standing`'s payload is the band plus
`reputationReport(state)` and `communityReport(state)` (`tools/registry/observe.ts:1413-1436`).

## Assessment

Calling this an "advisor standing band" is a framing error in the prompt's premise (and in
`get_standing`'s one-line description "Return counterparty standing"). The band is a
summary of the farm's solvency, so it cannot be varied independently of the farm's
finances, and it carries no information about any advisor's reliability. It leaks no hidden
truth: its inputs are published finance numbers.

**Runtime not re-probed.**
