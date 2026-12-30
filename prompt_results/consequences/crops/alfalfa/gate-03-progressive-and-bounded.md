# Gate 3 — Progressive and bounded

**Verdict: Partially functional.**

Stand-age yield decay, rain damage, storage spoilage and bale combustion all
worsen progressively under explicit clamps and integer tonne/kilogram bounds.
Two prompt expectations are not met: `alfalfaStandAgeFactor` never reaches its
0.65 floor before the 4-year stand expires, and repeated cutting does not thin
the stand.

## Trace tuple

| Slot | Evidence |
|---|---|
| Public tool / action and schema | `harvest_field` (age-based quality/feed factor); `manage_forage` (`mow_forage`/`bale_forage`); `sell_forage` |
| Registration / availability predicate | phase `M/A/E` on forage/sale tools; `harvest_field` phase `*` |
| Handler | `harvestQualityOverlay` → `alfalfaForageQuality`; `forageMaturityFeedFactor`; `baleForage`; `advanceForageNight` |
| Engine mutation | `cumulativeQuality` geometric daily product; `qualityPct` decay; `quantityKg` integer spoilage; `combustionRiskPct` nightly draw |
| Scheduler / Night caller | `advanceFieldCrop` (`crop-completion.ts`), `advanceForageNight` (`labor-system.ts`) |
| Persisted state | `cropStand.cumulativeQuality`, `forage.lots[].qualityPct`, `.quantityKg`, `.heatingRisk`, `.unsaleable`, `.depleted` |
| Observation / alert | `forageAlerts` aging (≥120 days) and combustion; `get_field_status` stand age |
| Recovery action | `manage_forage` bale/rake, `sell_forage`, `manage_pasture` graze |
| Buyer / disposal gate | `forageLotSaleBlockReason` ≥22%; `chargeUnsafeForageDisposalOnce` |
| Ledger / NAV settlement | Night spoilage/combustion `losses`/`inventory`; `perennialStandValueCents` |
| Exact source symbol | `alfalfaStandAgeFactor` (`crop-quality.ts:632`), `alfalfaForageQuality` (`:638`), `forageMaturityFeedFactor` (`:2166`), `foragePriceFactor` (`harvest.ts:600`), `advanceForageNight` (`forage.ts:799`) |
| Evidence class | source-verified |

## Bounded progressive curves (source arithmetic)

### Stand age (`alfalfaStandAgeFactor`)
`clamp(1 − (age − 1) × 0.08, 0.65, 1)` where `age = yearIndex − plantingYear + 1`:

| Age | Factor |
|---|---|
| 1 | 1.00 |
| 2 | 0.92 |
| 3 | 0.84 |
| 4 | 0.76 |
| 5 | 0.68 |
| 6 | 0.65 (floor) |

The stand is removed at day-365 Night when `age ≥ standLifeYears` (hardcoded 4
in `crop-completion.ts:1174` and `crop-zones.ts`). Max reached factor is **0.76**,
so the 0.65 floor is unreachable (F-03).

### Cutting quality (`alfalfaForageQuality`)
`qualityScore = clamp(cumulativeQuality × ageFactor × (1 − delayPenalty − rainPenalty), 0, 1)`
with `delayPenalty = max(0, delay − 3) × 0.008`, `rainPenalty = min(1, rain) × 0.25`.

- age 1, q 1.0, delay 0, rain 0 → 1.00 → **US No. 1**
- age 4, q 1.0 → 0.76 → **US No. 2**
- delay 20 days, age 1 → 1 − 0.136 = 0.864 → **US No. 1**
- delay 20 days, age 4 → 0.76 × 0.864 = 0.657 → **sample**
- rain 1.0, age 1 → 0.75 → **US No. 2**; rain + delay → **sample**

### Feed value (`forageMaturityFeedFactor`)
`clamp((0.55 + q × 0.45) × ageFactor − delay × 0.02, 0.4, 1.05)`.
Age 4 at fill maturity floors to 0.76; a 20-day delay floors at 0.4.

### Forage price (`foragePriceFactor`)
`timing = delay===0 ? 1.08 : max(0.75, 1 − delay×0.015)`; `weather = rainedOn ? 0.85 : 1`.
Floor 0.75; early premium 1.08.

### Bale combustion (`baleForage` / `advanceForageNight`)
`combustionRiskPct = clamp((moisture − 18)/(22 − 18) × 100, 0, 100)` for
18 < moisture < 22. Night rolls `forage.combustion`; on a hit the burned share is
`min(0.2, 0.02 + riskPct/400)` of the lot (cap `FORAGE_COMBUSTION_MAX_LOSS_SHARE = 0.2`).
A 20% bale risks 50%/night and loses ≈14.5% per hit; a 21.9% bale risks ≈97.5%
and loses the 20% cap per hit. A lot becomes `unsaleable` when heating and
`qualityPct < 60`.

### Storage spoilage (`FORAGE_STORAGE`)
Monthly rates: barn 0.5%, bag 1.5%, bunker 2.5%, field 4%; `moistureMultiplier 1.6`
for moisture > 22. Daily loss is floored to integer kg and posted to
`losses`/`inventory`.

## Gaps

- The 0.65 stand-age floor is unreachable under the 4-year stand life (F-03).
- Repeated cuts never reduce stand density; no thinning state exists (F-04).
- The bale-loop yield ignores `yieldPotentialPerAcre`, stand age and moisture
  quality, so a poor or aged stand still mows a fixed profile yield (F-06).
