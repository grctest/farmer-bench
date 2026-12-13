# Stage 8 - Profit, invariants and repeatability

Verdict: **Not established** for economics; source support for invariants and persistence is present.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| NAV counts a certified application's fee as an asset and a suspended one as a liability | source-verified | `src/farmbench/engine/scoring.ts:893-904` (`certificationNavCents`), `:975-978`, `:1429` |
| Forced-liquidation haircut is zero (no outlet sells a certification) | source-verified | `scoring.ts:1105` (`certification: 0`) |
| Application fields (start, certifiedAt, records, suspension) are validated every tick | source-verified | `src/farmbench/engine/state/invariants-extra.ts:884-940` (`assertCertifications`) |
| Records persist across the year boundary and the per-year duty grows | source-verified | `certificationRecordsComplete` loops from the start year to the current year (`src/farmbench/engine/certifications.ts:545-563`); `certificationExpectedRecords` (`:280-295`) |
| A second season requires a fresh record for the new year or the premium is withheld | source-verified | same loop; `:1073-1123` |
| Duplicate ID creation cannot collide | source-verified | id is `CERT-<year>-<day>-<count+1>` (`src/farmbench/tools/registry/certification.ts:152`); duplicate id rejected by the invariant set (`invariants-extra.ts:890-893`) |
| A fixed-seed 365-day run reaches terminal state | **not established** | no run executed (rules forbid it) |

## Economics reconciliation (source-derived, one year)

Terms: 1,200 cents/acre fee; 10% premium on eligible sales; 50,000-cent fraud fine if audited with incomplete records; 1 record/year.

- Fee: `1,200 * acres` cents, posted once.
- Premium on a sale of `q` units: `price * 10% * min(1, acres/q)` - see GF-02; at typical volumes the multiplier dominates, so the source-level premium is far below 10% of a real sale.
- If records are incomplete and the 20% draw fires: -50,000 cents and a suspension that zeroes the premium for 365 days.
- Break-even (fee vs premium) depends on sale volume, outlet, and crop, and cannot be settled without a run. No claim of profitability is made.

## Repeatability

Status and records live on the application, not on the field, so a second season keeps the certified status and must add records for the new year. A second enrolment is refused while the application is not expired (`certification.ts:120-134`), which is the intended durable-status behaviour. The exact "repeat corn/soybean two seasons" style replay was not executed.

## Findings

- **GF-08 (Low)**: `certificationNavCents` adds `application.feeCents` for a certified application even though the fee was already expensed at enrolment (cash outflow, marketing debit). It also subtracts the fee when suspended. Fix: value a certification at zero (it has no sale outlet) or document the intangible-asset treatment in `lat.md/scoring.md`. Positive regression: NAV is unchanged by enrolment except for the cash outflow. Negative regression: a suspension still shows a negative standing penalty.
