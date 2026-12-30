# 7. Profit

## Question

Does a fixed-seed 365-day year reward real stewardship and punish paper-only
enrollment, or are credits cosmetic?

## Test design

`probes/probe-profit.seed1.ts` (seed 1):

1. Establish a genuine completed `plant` work order on F-001 (day 120, via
   `configure_machine` → `plant_field` → two `endPhase` ticks).
2. Add the one field the public surface cannot produce — a `filedByAgent: true`
   operator entry bound to that work order — so the credit maths can be priced
   in isolation (the shipped evidence seam is stage-4 F1).
3. Price four arms over a 365-day calendar with the real Night expiry consumer
   (`expireEcosystemRecordsForState`) and the real `computeNav`:
   - no enrollment (setup baseline),
   - paper-only season enrollment,
   - stewardship (enroll → verify → settle),
   - early exit (enroll → verify → cancel).
4. Check the season-boundary expiry for a day-1 enrollment.

A full 1460-tick `endPhase` year was not run: measured ~6 s per `end_phase`
through the dispatcher (~2.4 h per arm) in this sandbox. The 365-day calendar
drives the real expiry consumer and real NAV instead.

## Result (seed 1, 40 acres, carbon/cover_crop, season contract)

| Arm | Day-365 NAV | Δ vs setup baseline |
|---|---|---|
| No enrollment | 22,231,715 | — |
| Paper-only enrollment | 22,217,715 | **−14,000** |
| Stewardship (verify + settle) | 22,242,915 | **+11,200** |
| Early exit after verify (cancel) | 22,113,315 at day 120 | **−64,400** vs same-day baseline |

- Stewardship beats no-enrollment by 11,200 cents ($112) = 25,200 credit −
  14,000 registry fee (280 cents/acre-season).
- Paper-only enrollment loses the 14,000 fee and gets nothing: −14,000.
- Permanence breach is punished: 2× clawback (50,400) on top of the fee.
- The economics are directionally correct; **the defect is reachability**.

## Reachability on the shipped public surface

As shipped, the stewardship arm cannot be reached: `verify_ecosystem_credits`
returns `REJECTED (no_filed_practice:cover_crop)` after a completed plant work
order, and `enroll_ecosystem_market_season` returns `FIELD_PRACTICE_INELIGIBLE`
(`probes/probe-ecosystem-loop.seed1.out`). Therefore, for an actual agent
playing seed 1 today:

- the only reachable ecosystem outcome is a catalog-term enrollment that pays
  the registry fee and never verifies (paper-only, −14,000), or
- a season enrollment that is refused outright.

So credits are **not cosmetic** in the engine, but they are **effectively
cosmetic** through the public tool surface: no agent can prove practice and
earn them.

## Season-boundary expiry

A day-1 season enrollment ends at **year 1 day 1**. On the clock roll into
year 1 day 1 it expires and auto-settles (+25,200 cash, NAV bucket 0). The
365-day benchmark stops after day 365 Night, so this fires at the boundary tick
only; a day-D enrollment (D > 1) ends at year 1 day D, past the horizon
(F4, stage 5).

## Secondary economics worth flagging

- Per-acre revenue differs hugely by programme: water-quality
  `nutrient_management` yields $108/acre-year (12 credits × 900c) against a
  $2.50/acre fee; carbon yields $6.30/acre against $3.50; biodiversity
  $22/acre against $4.00. With one field (40 acres), a single water-quality
  enrollment dominates the season's credit income (~$4,220 net). That is a
  balance question, not a bug, and it is moot while F1 blocks verification.
- No per-field/program acreage cap exists beyond `field.acres`, so one field
  can only be claimed once per field-year by the stacking guard.

## Evidence

- `probes/probe-profit.seed1.out` (arms, checkpoints, deltas, seasonBoundary).
- `probes/probe-ecosystem-loop.seed1.out` (shipped rejections).
- `src/farmbench/engine/scoring.ts#computeNav`.

## Fix directions

1. Fix F1 so the stewardship arm is reachable; re-run this probe to confirm the
   +11,200 arm is realized through the dispatcher with no injected state.
2. Fix F4 so season-end expiry is reachable for any enrollment day.
