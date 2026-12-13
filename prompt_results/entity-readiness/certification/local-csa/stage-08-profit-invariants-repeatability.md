# Stage 8 - Profit, invariants and repeatability

Verdict: **Not established** for economics; invariants and persistence are supported by source.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| NAV counts a certified application's fee as an asset and a suspended one as a liability | source-verified | `src/farmbench/engine/scoring.ts:893-904`, `:975-978`, `:1429` |
| No forced-liquidation value for a certification | source-verified | `scoring.ts:1105` (`certification: 0`) |
| Application state is validated each tick | source-verified | `src/farmbench/engine/state/invariants-extra.ts:884-940` |
| Records persist across years and the annual duty repeats | source-verified | `certifications.ts:545-563`, `:280-295` |
| Duplicate ids cannot occur | source-verified | id `CERT-<year>-<day>-<count+1>` (`certification.ts:152`); invariant `invariants-extra.ts:890-893` |
| A fixed-seed 365-day run reaches terminal state | **not established** | no run executed |

## Economics reconciliation (source-derived, one year)

- Fee: `800 * acres` cents, once.
- Premium: at the food hub only, `settledPrice * 12% * min(1, acres/units)` (LC-01) plus the channel's own 8% premium and standing curve.
- Exposure: 10% audit draw; if incomplete records are caught, -50,000 cents and a 365-day suspension.
- Break-even depends on food-hub volume and capacity (2,500 units/day) and cannot be settled without a run. No profitability claim is made.

## Repeatability

The certified status persists across the year boundary and the application cannot be duplicated while non-expired (`certification.ts:120-134`); a second season must add a record for the new year or lose the premium (LC-04 relates to the observation only). No replay was executed.

## Findings

- **LC-06 (Low)**: `certificationNavCents` adds the fee back as an asset after it was expensed (and subtracts it when suspended). Fix: value at zero or document the intangible treatment. Positive regression: enrolment changes NAV only by cash. Negative regression: suspension still shows a negative penalty.
