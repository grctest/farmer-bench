# Findings and fixes — barley

## Resolved since prior audit

No prior `prompt_results/` for barley were found; nothing to reconcile.

## Findings

### B1 — Malting protein band documentation disagrees (Low)

- Severity: Low
- Evidence: source-verified comment; plan band is a committed artifact
- Location: `src/farmbench/engine/crop-nutrients.ts:130` ("maltingBarleyQuality's 9-12.5%
  acceptance band") versus the plan-stated 11.5–13.5% band referenced by the prompt;
  `MALTING_PROTEIN_BAND_PCT` is used at `src/farmbench/engine/crop-quality.ts:1919`.
- Why it matters: two different acceptance bands are in circulation. Averaging them would hide the
  discrepancy; the code comment says 9–12.5%, so the plan text is stale, but the constant value was
  not readable through the search tool in this pass.
- Fix: read `MALTING_PROTEIN_BAND_PCT` directly, then correct the stale document (plan or comment)
  to match.
- Positive regression: a lot at the band midpoint is accepted; one just outside is rejected.
- Negative regression: a lot at 13% is never accepted as malting.

### B2 — Germination decay is a coarse three-level step (Low)

- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/crop-quality.ts:2145`–`2153` (returns 12 / 5 / 1).
- Why it matters: a lot one point above safe moisture and an overheated soaking lot above 13.5% can
  both land in the same 5 pp bucket, so the malting-premium loss is not proportional to exposure.
- Fix: interpolate by moisture and temperature, or document the step function as intentional.
- Positive regression: two wet lots at 14% and 20% show different germination decay.
- Negative regression: a dry cool lot stays at 1 pp per 30 days.
