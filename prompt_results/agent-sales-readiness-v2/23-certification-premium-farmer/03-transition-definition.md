# Stage 3 — Transition definition

**Question:** check `ORGANIC_TRANSITIONAL_DEFINITION`; is the transitional status
honored by the sale path?

## What the source shows

- `src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION`:
  `transition_years: 0`, `audit_probability_pct: 35`, `premium_pct: 9`,
  `fee_cents_per_acre: 1_500`, `annual_record_requirement: 2`, `crop_ids: ['*']`.
- `#certificationsWithTransitional` appends it unless the catalog already has it,
  and is called by the certification tool group, the compliance read, and the
  sale paths in `tools/registry/markets.ts` (lines ~846, ~1828) plus the Night
  lending audit.
- `#certificationStatus` computes `transitionEnd = startedAt +
  transition_years * 365`, so with zero years the application is `certified` on
  its start day; the status is clock-derived, and `expiresAt`/suspension still
  override.
- The sale path filters on `certificationCoversCrop` and pays the premium only
  when records are complete.

## Verdict

**Works as designed.** The transitional profile is a one-season, reduced-premium
(9%), record-heavy claim that is certified immediately; the catalog's real
three-year organic transition is unreachable in a 365-day run and is refused or
flagged by the tool. No gap.

## Evidence

Source-verified: `engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION`,
`#certificationsWithTransitional`, `#certificationStatus`.
