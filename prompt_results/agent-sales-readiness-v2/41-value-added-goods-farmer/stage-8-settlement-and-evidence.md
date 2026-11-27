# Stage 8: Settlement and evidence

Does a fixed-seed 365-day year show finished-good cash landing?

## Design intent

lat.md/validity-evidence#Baselines.

## Source-verified evidence

- None of the 12 scenarios in `docs/reference/scripted-year-baseline.json` sells a finished good; `src/farmbench/runner/scripted.ts` has no `sell_product`/processing scenario.
- The price→cash chain is source-verified only (`markets.ts:125-210`).
- Fixed-seed probe blocked by EIO (README Probe note).

## Verdict

GAP — no committed artifact proves finished-good cash or spoilage rejection.

## Finding (MEDIUM)

No reference-year scenario exercises a processing line or finished-good sale.

**Evidence:** scripted-year-baseline.json; scripted.ts

**Fix:** Add a `value_added_sale` scenario that builds a cheese line, processes a milk lot, sells in date, then ages a second lot and asserts `EXPIRED_PRODUCT` with zero cash delta.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
