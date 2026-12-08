# Findings and fixes — barley

## Resolved since prior audit

No prior `prompt_results/` for barley were found; nothing to reconcile.

## Findings

### B1 (Low -> Low, corrected evidence) — Malting protein band documentation disagrees (Low)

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
- **Corrected in enhancement pass:** the constant is readable now:
  `MALTING_PROTEIN_BAND_PCT = { min: 9, max: 12.5 }` (`crop-quality.ts:1862`), consumed at
  `crop-quality.ts:1919-1922` and mirrored by the specialty outlet
  (`tools/registry/markets-specialty.ts:1435-1436,1485-1486`) and observability
  (`tools/registry/observability.ts:721-722`). The `crop-nutrients.ts:130` comment is therefore
  correct; the stale text is the plan/prompt 11.5–13.5% band, which should be corrected to
  9–12.5%. (source-verified)

### B2 (Low) — Germination decay is a coarse three-level step (Low)

- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/crop-quality.ts:2145`–`2153` (returns 12 / 5 / 1).
- Why it matters: a lot one point above safe moisture and an overheated soaking lot above 13.5% can
  both land in the same 5 pp bucket, so the malting-premium loss is not proportional to exposure.
- Fix: interpolate by moisture and temperature, or document the step function as intentional.
- Positive regression: two wet lots at 14% and 20% show different germination decay.
- Negative regression: a dry cool lot stays at 1 pp per 30 days.
- Re-verified: the three-level return is unchanged (`crop-quality.ts:2145-2153`:
  overheated+wet 12, either 5, else 1), and the same step is re-derived at settlement from
  holding days in `cropQualityRefusal` (`crop-quality.ts:2322-2333`), so it affects both
  stored-lot germination (`decayedGerminationPct`, `:2156-2167`) and sale refusal. (source-verified)

## Enhancement pass summary

| ID | Disposition |
|---|---|
| B1 | Corrected (constant now read: 9-12.5%; plan band is the stale one) |
| B2 | Confirmed (also re-derived at settlement) |

Counts: 1 confirmed / 1 corrected / 0 invalidated / 0 new. No new barley defect was found in
the re-check of the malting/storage path: stored germination decay is re-applied at settlement
from `holdingDays` (`crop-quality.ts:2322-2333`), and the malting outlet requires the persisted
`malting` grade plus spec gates (`markets-specialty.ts:1470-1475`).

Fix assessment: B1's fix is satisfied by reading the constant - correct the plan band to
9-12.5%, not the code comment. B2's interpolate-or-document fix is valid as written; if the step
is kept, document that settlement re-derives it from holding days.
