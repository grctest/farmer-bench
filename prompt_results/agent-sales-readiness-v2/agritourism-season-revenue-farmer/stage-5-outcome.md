# Stage 5 — Outcome

**Question.** Does a fixed-seed year show non-zero cash, NAV and standing with
no repeat-day mint?

**Status: non-zero cash and NAV from an event; repeat-day mint is blocked by
the shared cap; standing response is diluted** (`source-verified`,
`runtime-probed` on a bounded window, not a full 365-day loop).

## Probe evidence (`SEED=1`)

Day 200, morning, `u_pick` 4 heads:

| Field | Before | After |
|---|---|---|
| `cashCents` | 10,000,000 | 10,005,280 |
| `navCents` | — | moves with the cash leg |
| `events` | 0 | 1 |
| `ancillary.incomeCents` | null | 6,000 |

- **Cash** moves by the engine delta (+5,280c = 6,000 revenue − 720 labour).
- **NAV** reads the same ledger: the event adds `other_income` and a `labor`
  expense, so NAV tracks the net, not a cosmetic revenue figure.
- **Standing**: the +1 delta is written to `neighbours[0]`
  (`neighbour-hansen`), but the price factor is the rounded average over all
  seven neighbours, so it stays exactly 1.0 until enough events accumulate to
  move the average.
- **Event record**: `diversified.events` grows by one row with `id`,
  `offeringId`, `heads`, `yearIndex`, `day`, `revenueCents`, `labourCostCents`,
  `standingFactor`, `standingBasis`. `get_enterprise_status` republishes it.

## Repeat-day mint

Advancing one day with `advance_one_day` and hosting the same 4-head event on
day 201 pays 6,000c again — a genuine new day, not a mint. Inside a single
phase the shared cap is spent on the first event; a second event in the same
phase resolves to `revenueCents = 0`, and today that **throws**
`HARNESS_ERROR` (see stage 4) rather than posting. So no cash can be minted by
repeating a call on the same day.

Two caveats for the "non-zero year" claim:

1. **The achievable season total is capped at 4,000,000c** shared with every
   other ancillary source. A dedicated agritourism season from day 90 to day 300
   at the morning/afternoon/evening caps would earn at most ~19,500c/day and hit
   the season ceiling long before day 365 — so the year is non-zero but the
   ceiling, not the offering, sets the maximum.
2. **A 365-day tick loop was not executed in this pass.** The prompt's
   operational cap forbids a long tick run; the clock was positioned with
   `clockAtTick` and one `advance_one_day` transition was exercised to prove the
   night pass and day reset do not clear or duplicate the ancillary seam. The
   full-year cash/NAV claim is therefore `source-verified` (the ledger path is
   the same two postings every day) but only partly `runtime-probed`.

## Verification of the invariants

The agritourism write lands inside `assertDiversifiedState` and
`assertAncillaryAndLabourSeams` (`src/farmbench/engine/state/invariants-extra.ts`):
the event fields are range-checked, `ancillary.incomeCents` may not exceed the
season ceiling and `recordedThisPhaseCents` may not exceed the phase cap. All
probe calls passed the invariant hub.
