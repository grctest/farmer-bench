# Stage 1 — Identity and terms

**Scope.** `arc_plc` is the ARC/PLC price/revenue support payment on base acres. Verify the published constants (AGI ceiling 90,000,000¢, payment limit 12,500,000¢, base-acre factor 85%) are state-derived and exposed by `get_programs`.

**Stage result: Partially functional** (constants live and state-derived; numeric terms not exposed by any readout — FA-08).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| Program identity and canonical crop key | `src/farmbench/engine/programs.ts#fsaCropKey` | source-verified | wheat→winter_wheat; corn/soybean pass through |
| AGI ceiling = 90,000,000¢ | `src/farmbench/engine/programs.ts#FSA_AGI_CEILING_CENTS`, `#fsaEligibility` | source-verified | live gate in `fsaEligibilityForState` |
| Payment limit = 12,500,000¢ | `src/farmbench/engine/programs.ts#FSA_PAYMENT_LIMIT_CENTS`, `#arcPaymentCents`, `#plcPaymentCents` | source-verified | applied per crop (FA-02) |
| Base-acre factor = 85% | `src/farmbench/engine/programs.ts#FSA_BASE_ACRE_FACTOR_PCT` | source-verified | used in both payment formulas |
| ARC guarantee 86% / max payment 10% | `#ARC_REVENUE_GUARANTEE_PCT`, `#ARC_MAX_PAYMENT_PCT` | source-verified | used in `arcPaymentCents` |
| Enrolment day 30 | `#FSA_ENROLMENT_DEADLINE_DAY` (= `FSA_DEADLINE_BASIS_DAY` = 30) | source-verified | enforced by `apply_grant` |
| Acreage-report day 137 | `#FSA_ACREAGE_REPORT_DEADLINE_DAY` | source-verified | enforced by `file_acreage_report` and `postFsaArcPlc` |
| Payment day 215 | `#FSA_PAYMENT_DAY` | source-verified | `postFsaArcPlc` gate |
| Spot-check tolerance 5% | `#FSA_ACREAGE_SPOT_TOLERANCE_PCT` | source-verified | used by `postFsaArcPlc`; readout hardcodes 5 (FA-06) |
| Duplicate calibrated table | `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_RULES` | source-verified | same values, unused → drift risk (FA-07) |
| Constants exposed by `get_programs` | `src/farmbench/tools/registry/observe.ts` (`get_programs`) | source-verified | **not exposed** (FA-08) |

## Complete trace

- **Public tool / action:** `get_programs` (`domain: observe`, `action: get_programs`, `phase: '*'`) — always provider-visible, no `available` predicate; reads `state.programsState.applications` and derives `fsaPrograms` only for crops with an `arc_plc:` entry (`fsaCropKey` of the entry's third segment).
- **Schema:** `get_programs` takes no economic input; returns `{...programsState, programs:[...]}` including per-crop `eligible`, `eligibilityReasons`, `baseAcres`, `filedAcreage`, `payment` (from `fsaPaymentReadout`), `deadlines` (election/acreage/payment with `enablingTool`), `signupWindow`, `enablingTools`.
- **Registration / availability:** single registry entry in `observeToolEntries`; `phase: '*'`; no placeholder; no state predicate, so reachable in every phase.
- **Handler → engine:** `observe.ts` `get_programs.invoke` → `fsaEligibilityForState(state, crop, fsaYearIndex)` and `fsaPaymentReadout(state,{crop})`.
- **Scheduler/Night caller:** none for the read path.
- **Persisted state / invariants:** read-only; `assertProgramsState` (`src/farmbench/engine/state/invariants-extra.ts`) validates unique application keys and finite non-negative funds.
- **Observation / alert:** deadlines published only when an election exists (see stage 7).
- **Ledger / NAV:** none; payment settles at Night (stage 5).
- **Evidence class:** `source-verified`.

## Constants — exact source

- `FSA_AGI_CEILING_CENTS = 90_000_000` (`programs.ts`); mirrored by `FSA_CALIBRATED_RULES.agiLimitCents = 90_000_000` (`calibrated-finance.ts`).
- `FSA_PAYMENT_LIMIT_CENTS = 12_500_000`; mirrored by `FSA_CALIBRATED_RULES.paymentCapCents = 12_500_000`.
- `FSA_BASE_ACRE_FACTOR_PCT = 85`; mirrored by `FSA_CALIBRATED_RULES.baseAcreFactorPct = 85`.
- `ARC_REVENUE_GUARANTEE_PCT = 86`, `ARC_MAX_PAYMENT_PCT = 10`; mirrored in `FSA_CALIBRATED_RULES`.
- `FSA_ENROLMENT_DEADLINE_DAY = FSA_DEADLINE_BASIS_DAY = 30`; `FSA_ACREAGE_REPORT_DEADLINE_DAY = 137`; `FSA_PAYMENT_DAY = 215`; `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5`.
- Signup window: `FSA_CALIBRATED_RULES.signupStartDay = 259` (Sep 16), `signupEndDay = 345` (Dec 11); `fsaSignupOpen(day)` is the predicate and `fsaElectionDeadlineFor(day)` returns 345 inside the window, else 30.

## Exposure gap

`get_programs` returns no numeric terms: no `agiCeilingCents`, `paymentLimitCents`, `baseAcreFactorPct`, `arcRevenueGuaranteePct` or `arcMaxPaymentPct`. A grep for these symbols across `src/farmbench/tools/` yields zero hits, so no tool publishes them (FA-08). An agent can observe `eligible:false` with `AGI_CEILING_EXCEEDED` in `reasons` but cannot read the threshold.

## Terminology / doc check

`lat.md/information-programs.md` describes the eligibility rules and calibrated tables accurately at the level of "checked by `fsaEligibility`" and lists the calibrated constants; it does not promise a numeric terms block in `get_programs`, so the code/doc match, but the audit expectation of exposure fails.

