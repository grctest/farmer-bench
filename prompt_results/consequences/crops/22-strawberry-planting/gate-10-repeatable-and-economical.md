# Gate 10 — Repeatable and economical (strawberry planting)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Multi-year care | Year-indexed guards allow a second cycle (`perennial-blocks.ts:446-448,497-499`) | source-verified | Pass |
| Second-season factor | Age 2 base `1.583` clamped to `1.2` (`1284-1285,1317`) | source-verified | Pass |
| Guard safety | Rejections return `{ok:false}` without mutation (`337-344,439-448,487-499,857-886`) | source-verified | Pass |
| Terminal state | Removal is the capital exit (`1193-1272`) | source-verified | Pass (source) |
| 365-day viability | First harvest possible in year 0 after establishment day (age 1 ≥ 1) (`863-870`) | source-verified | Positive |
| Payback disclosure | `noMonetizationPath: false`, `inHorizonSaleOutlet: 'sell_perennial_fruit'` (`registry/perennial-blocks.ts:495-497`) | source-verified | Pass |

## Economic arithmetic (1 acre, open_center, seed 42)
- Year-0 outlay: `600,000 + 12,000 + 18,000 = 630,000¢`.
- First-year lot (pruned, load 75): `12,838 lb × 110¢ = 1,412,180¢` unhaircut → `706,090¢` after the 50% haircut.
- Net first-year: `706,090 - 630,000 = +76,090¢` (before noise, owner hours and any other costs).
- Missed prune: factor `0.779` → grade US No.2 (`0.85` gradeFactor): `10,906 × 110 × 0.85 = 1,019,711¢` unhaircut → `509,855¢`; net `-120,145¢`.

## Gate verdict
**Pass, marginally economical.** The only profile that can monetise inside the horizon; the
provisional haircut makes the margin thin and sensitive to care. Repeatable in source.
