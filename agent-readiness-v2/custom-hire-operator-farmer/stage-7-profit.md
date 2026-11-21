# Stage 7 — Profit

**Question:** does a fixed-seed 365-day custom-hire year pay back machinery, fuel and upkeep within the ancillary caps?

## Intended behavior (design docs)

- `lat.md/enterprise-economics.md#Ancillary income` frames ancillary income as a buffer with per-phase caps and owner-hour conflicts, not a dominant strategy.
- `lat.md/scoring.md#NAV and outcomes` makes NAV the single source of truth.
- `lat.md/runner-scripts.md#Scripted farm driver` and `#Personas and scenarios` publish fixed-seed reference results; `lat.md/validity-evidence.md#Baselines` states that `docs/reference/scripted-year-baseline.json` records deterministic 365-day results for three seeds and is "reproducibility evidence, not a profitability guarantee."

## What works now

- **The four-phase clock completes a full season.** `farmbench run --driver scripted_farm_year --seed 1` runs 1,460 ticks (365 × 4) to `outcome: 'completed'` with a final hash and full NAV breakdown.
- **Night finance settles the payable wall**, visible through `get_upcoming_obligations` / `buildObservation.cashFlow` (`src/farmbench/engine/observe.ts`:795-820, 1270+) — including scheduled contractor bookings, lease rent and other payables.
- **Income and cost postings reconcile.** Under-cap ancillary jobs, contractor hires, cancellation penalties, refuelling and shop orders all produce balanced postings visible in `get_financial_report` and reflected in NAV inputs (verified in stages 2–5).

## What is broken or missing now

1. **No custom-hire driver or scenario (F18, still open).** `LIFECYCLE_DRIVERS` (`src/farmbench/runner/lifecycle-drivers.ts`) and `SCENARIOS` (`src/farmbench/runner/scenario-library.ts`) contain crop/livestock personas; none runs a service business. There is no fixed-seed evidence that a custom-hire year can be played end-to-end, let alone profitably.
2. **The only published 365-day result loses money on all three seeds (calibration, still open).** `docs/reference/scripted-year-baseline.json`: opening NAV 27,486,000c; seed 1 terminal 21,936,166c (`profitCents: -5,549,834`), seed 2 −5,007,120c, seed 3 −4,858,164c; `profitable: false` for all. `implementation-status.md` "Remaining work that needs external data" explains the ~$50k/yr loss is a fixed-cost/yield calibration problem (household draw $3,000/month, $225/acre rent) needing external data, not an arbitrary constant; no profitability floor was added.
3. **The service revenue path cannot deliver a capped, genuine year (F1–F8 fixed/open mix).**
   - Capped and loss-making jobs now settle honestly (F1/F15 **FIXED**), and the cap is cumulative (F3a **FIXED**) — so the v1 "large job pays nothing" and "beat the cap with sub-cap calls" exploits are gone.
   - But there is still no neighbour demand/offer seam (F2/F9), so "jobs per season" is unconstrained by the world.
   - The dominance guard never stops repeated cap-hitting income (F3b), lateness costs no money (F4), contractor work consumes no fuel/wear (F8), client ids are unvalidated (F14), and the opening gifts ten machines (F13) so there is no capital outlay to amortise.
4. **Consequently "payback within caps" cannot be answered.** A nominal upper bound is computable (morning 6,000c + afternoon 9,000c + evening 4,500c = 19,500c/day ≈ 7.1M c/year if one job per phase hits the cap), but it is an artifact of self-reported rates, not a modelled service market. It is not evidence of a playable enterprise.

## Exact fixes

- Add a `custom_hire_year` scripted driver/scenario using only public tools: start from a small fleet, post/accept neighbour offers, perform timed jobs, refuel/maintain, record capped income with real costs, settle liabilities, and report opening vs terminal NAV. Publish `docs/reference/custom-hire-year-baseline.json` and extend `scripts/check-reference-year.ts` to verify it (F18).
- Fix the remaining F2/F3b/F4/F6/F8/F13/F14 items first; without demand, liability, capacity drawdown and cost attribution, any profitability result is meaningless.
- Add an enterprise-level assertion (e.g. in `get_financial_report`) showing custom-work gross, capped cents, liability cents and cumulative ancillary income against the per-phase cap.
- Resolve fixed-cost/yield calibration with defensible external data before publishing any profitability claim (implementation-status.md remaining work #1).
