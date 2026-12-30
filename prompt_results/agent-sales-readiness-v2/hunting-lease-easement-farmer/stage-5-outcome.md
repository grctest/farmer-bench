# Stage 5 — Outcome

Question for this stage: *does a fixed-seed year show real cash and NAV with no double-pay
and forged per-acre rates ignored?*

## What works (`runtime-probed`, seed 1)

- **Real cash.** The easement enrollment moved `260,000c` into `gov_payments` and `cash` via
  one keyed posting; termination moved `52,000c` back out. Final state after the probed loop:
  `cash 2,864,000c`, `gov_payments 208,000c`, `other_income 0`, `accounts_payable 0`.
- **No double pay.** A second enrolment on the same field/year is refused; the once-key
  `land-payment:<enrollmentId>` prevents a re-book; the cycle guard blocks same-year
  re-enrolment after termination; and a night sweep does not re-book (covered by
  `tests/land-enterprise-gates.test.ts` and re-checked here by the absence of extra postings
  after the sweep).
- **Forged per-acre rates are refused** at the boundary (`VALIDATION_ERROR`, additional
  properties), so the engine's published band is the only rate authority.
- **NAV does not double count.** `landEnterpriseNavBucket` (`land-enterprises.ts:818`) feeds
  `landEnterpriseReceivable` in `src/farmbench/engine/scoring.ts:1054`, which is annotated a
  *memo line excluded from the total* (`scoring.ts:260-262`, `:1096-1115`), while the payment
  itself is already in cash. Naming and comment match.
- **Low-hanging profit signal**: `landEnterpriseOpportunityRelevance`
  (`land-enterprises.ts:833`) and `profit-opportunities.ts:218` surface the `enroll_land_enterprise`
  opportunity once a field is free.

## What is broken or missing

- The fixed-seed *full-year* loop is not verified end-to-end in this pass: a single 30-day
  `end_phase {wake_in_days: 30}` sleep took **245,595 ms** (4 m 05 s) in this environment, so
  a 365-day season would exceed the probe budget by an order of magnitude. This is a
  `probe-gap`, recorded as finding **F8**: long-horizon agent runs are not practically
  runnable here and the benchmark's own progress loop is the slow path.
- **Economic calibration (source observation).** With the starting lease at
  `108,000c / 40 ac = 2,700c/ac` and the easement band at `6,500c/ac` (hunting `2,500c/ac`),
  a full 40-acre easement pays 2.4x the cash rent with no input cost and (per stage 3) no
  loss of cropping when partial. Even at full commitment it is a strong, one-click revenue
  line relative to the rest of the farm's year. This is not a bug in the settlement but it
  is uncalibrated against the lease family; report as finding **F9** for a design decision.
- **Idempotency / replay.** Confirmed working (keyed postings, cycle rows), no action needed.

## Bottom line

The settlement and scoring seams are sound. The blockers are upstream: getting enrolled at
all (F1), partial enrolment paying without acre removal (F3), and duty error codes scoring
as harness faults (F2).
