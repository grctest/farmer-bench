# Stage 6 - Currency reconciliation

**Question:** does `financeDelta` equal the before/after `buildObservation`
finance fields exactly?

## Contract (what the docs promise)

- `lat.md/finance.md#Ledger`: "Every balance scoring reads is a projection of
  posted ledger entries rather than an independent counter."
- `lat.md/finance.md#Night settlement`: Night passes produce the cash, debt and
  NAV movements.
- `lat.md/scoring.md#NAV and outcomes`: NAV always carries both holding and
  forced-liquidation bases; the terminal basis is holding only for a completed
  outcome.

## Implementation

`src/farmbench/engine/observe.ts#observationDelta` (4735-4759) builds:

```
financeDelta = {
  cashCents:          current - previous,      // omitted when equal
  debtCents:          current - previous,      // omitted when equal
  operatingLineCents: current - previous,      // omitted when equal
  navCents:           current - previous,      // ONLY when both are numbers
}
```

from `Observation.finance` (`observe.ts` 2806-2818), populated at 4391-4402:
`cashCents`/`debtCents`/`operatingLineCents` from `state.finance`, and `navCents`
from `options.navCents ?? terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')`.
`financeDelta` is omitted entirely when all four are unchanged (4810).

## What works

- **Cash, debt and operating line reconcile exactly.** They are plain subtractions
  of the same fields on both sides; there is no rounding or resampling.
- **The full view has one cash authority.** `Observation.finance.cashCents` is
  `state.finance.cashCents`, which the invariant hub requires to equal the
  `cash` ledger balance (`lat.md/invariants.md#Invariant hub`), so in the live path
  a cash delta is backed by ledger postings.
- **NAV is computed fresh on the get_observation path.** The handler passes no
  `navCents` option, so the value is `terminalNavCents` of the live state, not a
  stale snapshot.
- **Unchanged fields are omitted, not zeroed**, so a consumer can distinguish
  "no movement" from "+0".

## What is broken or missing

1. **An absent NAV on one side is indistinguishable from an unchanged NAV.**
   The guard `typeof previous.finance.navCents === 'number' && typeof current.finance.navCents === 'number'`
   (4754-4756) silently drops the delta when either side lacks the field. This is
   not hypothetical: `src/farmbench/runner/delegation.ts#workerObservation`
   (118-144) constructs a live `Observation` whose `finance` object contains
   only `cashCents`, `debtCents` and `operatingLineCents` when the worker's
   information scope excludes finance - no `navCents`. Any delta between such
   views (or between one and a full view) reports no NAV change even when the
   farm's NAV moved. The `Observation.finance.navCents` comment admits the field
   is optional precisely for these hand-built observations (observe.ts 2810-2815).
2. **NAV has no basis label and can switch basis silently.** `terminalNavCents`
   uses the forced-liquidation basis once bankrupt (observe.ts 4398-4400). A
   bankruptcy between two observations produces a large `navCents` delta that is
   a valuation-basis change, not an operating loss, and nothing in
   `ObservationDelta` says `holding` or `forced`. `lat.md/scoring.md#NAV and outcomes`
   promises both bases are always carried; the delta carries neither.
3. **A cash delta can appear with no posting evidence.** `financeDelta` is
   computed from `finance.cashCents`; it is not tied to `changes.postings`. Under
   observability `delayed`, `src/farmbench/runner/observability.ts#applyObservability`
   deliberately clears `activity.postings` and `activity.events` for the current
   day (221-225), so a same-day cash movement arrives with an empty posting
   diff. Even at `full`, `activity.postings` is only the current day's postings
   (observe-views.ts 5253-5270) and the delta does not attach the posting ids that
   moved cash; the agent must sum ledger entries itself to prove the number.
4. **NAV moves are often unattributable.** The delta has no NAV bucket breakdown
   and `changes` covers no inventory, machinery, market or contract records. A
   `navCents` change caused by a market close or inventory revaluation has no
   corresponding entry in the change sets, so the agent sees a number it cannot
   trace.
5. **Two cash readouts, one delta.** `Observation` carries both the top-level
   `cashCents` and `finance.cashCents` (4337, 4392). The delta reports only the
   finance one; a consumer reading the top-level field in a delta gets nothing.
6. **`financeDelta` is a subset of `Observation.finance`.** `emergencyLoan`
   (terms, distress reason, open loans) can change with no delta field, and
   `cashFlow`, `lender` and `yesterday` are not covered either.

## Fixes

- Emit NAV unconditionally with an explicit unavailable marker:
  `navCents: number | null` plus `navBasis: 'holding' | 'forced'`, and same for
  cash/debt so a missing side is visible.
- Attach the posting ids (and their net cash effect) to `financeDelta`, or add
  `cashEvidence: { postingIds, netCents }` so a cash delta always reconciles to
  `changes.postings`.
- Add a `navBuckets` delta (or at least the top three movers) so a NAV change is
  attributable; `src/farmbench/engine/scoring.ts#computeDetailedNav` already
  produces the breakdown.
- Report `emergencyLoan` changes or document that `financeDelta` covers only
  four fields.
- In delayed mode, compute the delta before the observability filter (or mark
  the finance delta as unverifiable while postings are withheld).

## Evidence

Source-verified: `src/farmbench/engine/observe.ts`,
`src/farmbench/runner/delegation.ts`, `src/farmbench/runner/observability.ts`,
`src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/state/nav.ts`.
Test-pinned: `tests/unit/tools/leakage.test.ts` (195-241) asserts
`financeDelta` equals the exact cash and NAV differences for a live state;
`tests/unit/engine/p0-observation-pipeline.test.ts` (158-166) asserts the cash
delta.
Runtime-probed: none.
