# Findings and fixes — dry bean

## Resolved since prior audit

No prior `prompt_results/` for dry bean were found; nothing to reconcile.

## Findings

### D1 — Pod-shatter loss ignores field acres (Medium)

- Severity: Medium
- Evidence: source-verified
- Location: `src/farmbench/engine/crop-quality.ts:2104`–`2114`; `input.acres` is used only as a
  positive guard at line 2111, and `raw = Math.min(DRY_BEAN_SHATTER_MAX_LB, past * 12)` at line 2112.
- Why it matters: every field loses at most 400 lb per day-rate curve regardless of size, so a
  10-acre field and a 1,000-acre field settle the same absolute shatter pounds. On large fields the
  loss is economically negligible; on small fields it is disproportionate. The parameter name
  `acres` and the unit `lb` imply a per-acre rate.
- Fix: scale by acres, e.g. `Math.min(DRY_BEAN_SHATTER_MAX_LB * acres, past * 12 * acres)`, or
  rename the constant to a per-field cap and document it.
- Positive regression: two fields of 10 and 100 acres left 5 days past the deadline settle shatter
  in proportion to acres.
- Negative regression: a field harvested on day 234 settles zero shatter.

### D2 — Pound lots flow through bushel-named settlement parameters (Low)

- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/elevator.ts:916`, `:1034`.
- Why it matters: dry bean is priced per lb at 35¢; the parameters are `quantityBu`/
  `priceCentsPerBu`. The product is correct, but the naming invites a future bushel conversion
  using the 60 lb/bu test weight.
- Fix: rename to unit-neutral names or add a unit discriminant.
- Positive regression: settle a 2,000 lb lot at 35¢/lb and assert the pound product.
- Negative regression: assert no test-weight multiplication on the path.
