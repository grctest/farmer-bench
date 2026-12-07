# Verification record — livestock cold winter ration

## Method

Static verification by reading `lat.md` design docs and the cited source symbols. No shell or code execution was available, so no seeded 365-day run or test suite was executed. Claims are traceable to inspected file/line locations; runtime magnitudes are inferred from the code.

## Docs read

- `lat.md/livestock-systems.md` (cold uplifts, winter rations, housing)
- `lat.md/community-welfare.md` (housing and pasture context)
- `lat.md/nutrient-herd-detail.md` (reserves and mortality)
- `lat.md/weather.md` (cold snaps, wind chill, work windows)
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`
- `prompts/environmental-prompts/README.md`

## Claims checked

| Claim | Method | Status |
|---|---|---|
| Cold uplift constants published | `grazing.ts:116-118` | Verified |
| `winterRationForHousing` computes ration, water, bedding | `grazing.ts:547-590` | Verified |
| Confined housing defaults to heated water | `grazing.ts:559`; caller `livestock-tick.ts:1337` | Verified by inspection |
| Winter bedding multiplier applied | `grazing.ts:128`, `:580`; `livestock.ts:409-470` | Verified |
| Cold uplift gated to non-growing season | `livestock-tick.ts:1328-1392` | Verified |
| Wind chill + danger threshold | `livestock-depth.ts:289-305`; `livestock-tick.ts:244` | Verified |
| Reserve coverage and mortality math | `livestock-reserves.ts:196-350` | Verified |
| Bedding dry window mismatch | `observe-alerts.ts:1639-1641` vs `livestock-husbandry.ts:704`, `:786` | Verified |
| Never-bedded herd skips shortfall | `livestock-husbandry.ts:807-828` | Verified by inspection |
| Infinity coverage sentinel | `livestock-reserves.ts:284`, `:352` | Verified |

## Not verified (residual uncertainty)

- Actual head loss and profit delta between winter-prepared and under-fed herds under one seed (requires a run).
- Whether any tool passes `waterHeated` explicitly on another path (only the inspected tick caller was checked).
- The exact JSON transport behaviour for `Infinity` coverage values.
