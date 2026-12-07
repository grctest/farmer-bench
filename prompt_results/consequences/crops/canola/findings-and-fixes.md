# Findings and fixes — canola

## Resolved since prior audit

No prior `prompt_results/` for canola were found; nothing to reconcile.

## Verified negative claim

The legume-credit exclusion holds: `LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS` contains `canola`
(`src/farmbench/engine/crop-quality.ts:629`), it is honored at `crop-quality.ts:665` and
`src/farmbench/engine/field-history.ts:69`, and no oilseed-category match grants canola a credit.
`LEGUME_N_CREDIT_LB_AC` is keyed by the preceding legume crop, not by an oilseed successor.

## Findings

### C1 — Two independent pod-shatter curves compose on canola harvest (Medium)

- Severity: Medium
- Evidence: source-verified
- Location: `src/farmbench/engine/crop-completion-harvest.ts:601` (generic
  `shatterLossFactor`) and `:1155` (`1 - canolaShatter / 100`), with `canolaShatterPct` at
  `src/farmbench/engine/crop-quality.ts:2079`.
- Why it matters: a delayed canola harvest can lose quantity to both the generic moisture/delay
  shatter curve and the canola-specific exposure curve. The source comment says "alongside", but
  double-counting would over-penalise canola relative to other oilseeds and is hard to detect from
  the lot.
- Fix: make one curve authoritative (e.g. disable the generic shatter for canola when
  `canolaShatterPct` is applied) or document and test the intended product.
- Positive regression: delay canola harvest 10 days; assert the total loss equals the documented
  product and not the sum of two independent curves.
- Negative regression: delay sunflower harvest the same period; assert only the generic curve
  applies.

### C2 — Tiny-seed stand fraction is catalog-only unless the planting path consumes it (Low)

- Severity: Low
- Evidence: source-verified catalog; caller not fully traced
- Location: catalog `canola.json:39` (`typical_final_stand_fraction: 0.65`), seed rate
  `canola.json:35` (5.5 lb/ac).
- Why it matters: the audit brief requires confirming the 0.65 stand and 5.5 lb/ac rate are not
  replaced by row-crop defaults. The catalog carries them; the planting-population caller was not
  traced end to end in this pass.
- Fix: none if the population factor reads the catalog; otherwise wire it.
- Positive regression: plant canola and assert the emerged population equals 5.5 lb/ac × 0.65.
- Negative regression: assert no corn/row-crop default population is applied.
