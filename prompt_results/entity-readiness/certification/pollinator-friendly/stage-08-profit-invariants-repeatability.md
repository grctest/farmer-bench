# Stage 8 - Profit, invariants and repeatability

Verdict: **Not established** for economics; invariants and persistence are supported by source.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| NAV counts the fee for certified and subtracts it for suspended | source-verified | `src/farmbench/engine/scoring.ts:893-904`, `:975-978`, `:1429` |
| No forced-liquidation value | source-verified | `scoring.ts:1105` |
| Application state is validated each tick | source-verified | `src/farmbench/engine/state/invariants-extra.ts:884-940` |
| Records persist and the annual duty repeats | source-verified | `src/farmbench/engine/certifications.ts:545-563` |
| Duplicate ids cannot occur | source-verified | `src/farmbench/tools/registry/certification.ts:152`; invariant `invariants-extra.ts:890-893` |
| A fixed-seed 365-day run reaches terminal state | **not established** | no run executed |

## Economics reconciliation (source-derived, one year)

- Fee: `1,000 * acres` cents, once.
- Premium: 6% of settled price on seven crops, times `min(1, acres/units)` (PF-03), at any outlet with complete records.
- Exposure: 15% audit draw; incomplete records can cost 50,000 cents and a 365-day suspension.
- Break-even depends on the crop mix and volume; it cannot be settled without a run. No profitability claim is made.

## Repeatability

Status persists across the year boundary; the application blocks duplicate enrolment while non-expired (`certification.ts:120-134`); each new year needs a fresh record or the premium is withheld. No replay was executed.

## Notes

PF-06: apiary state (hives, colony health) never enters the pollinator certification; the catalog documents this neutrality (`certifications.json:133`) and the unit test pins it (`tests/unit/entity-readiness/contractors-certification-auditor.test.ts:630`). Recorded as a Low design gap, not a defect.
