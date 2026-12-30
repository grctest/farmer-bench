# Mycotoxin risk

## Scope

Find live callers of `mycotoxinRiskIndex`; does wet holding raise a risk that reaches grading and settlement?

## Source chain (`source-verified`)

`src/farmbench/engine/drying.ts#mycotoxinRiskIndex` (line 1422) is a bounded 0–100 curve:

```text
wetness = max(0, effectiveMoisturePct - 14)
warmth  = max(0, grainTemperatureC - 10)
index   = min(100, wetness * warmth * storageHours * catalogCoefficient)
```

then composed with `donAdjustedMycotoxinRisk`. `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50` (`drying.ts:1325`).

Live callers / chains:

| Caller | Chain to consequence |
|---|---|
| `drying.ts#ownMycotoxinRiskIndexForCoStorage` (line 1653) | `effectiveGradeForLot` (1474) → `spotQuoteForLot` (`markets.ts:860`) / `sellSpotLot` (`markets.ts:951`) → cash |
| `drying.ts` line 1877 (`grainStorageRiskReadout`) | `get_storage_status` (`observability.ts:247`) and observation `storage` riskSummary |
| `tools/registry/markets-tool-sell-spot.ts:593` | `settlementGradeCapForLot` (`crop-quality.ts:2877`) → `spotGrade` → `settledLotPriceCents` → sale price |
| `tools/registry/logistics.ts:1849` | elevator / sale ticket readout and grading |
| `engine/bin-entry.ts:165` | bin-entry dust/fire risk |
| `engine/observe-views.ts` (`buildSalesObservationSlices`) | per-lot `mycotoxinRiskIndex` / `sampleGradeSuspected` readout |

Wet holding is real state, not a synthetic input:

- `withWetHoldingClockAtHarvest` (`drying.ts:1795`) is called at harvest (`crop-completion-harvest.ts:1689`) and stamps `wetHoldingHours`/`wetHoldingLimitHours` once moisture exceeds the catalog safe ceiling.
- `advanceWetHoldingClocks` (`storage-logistics.ts:959`) runs nightly from `market-system.ts:548` and adds elapsed hours.

## Runtime probe (seed 1) — `runtime-probed`

### Live clock tick

A 1,000 bu corn lot with `moisturePct: 20`, `grainTemperatureC: 25`, `wetHoldingHours: 0`, `wetHoldingLimitHours: 24` was placed in `grain_bin_hopper` and `advance_one_day` was invoked through the dispatcher:

```text
{"ok":true,"code":"OK","ms":17348,"day":2,"beforeHours":0,"afterHours":24,"risk":43.2,"suspect":false,"status":"wet_limit_exceeded"}
```

So the holding clock advances in a real tick; after 24 hours the index is 43.2 (below the 50 sample threshold). The 48-hour state reaches 86.4 (probe below).

### Risk → grade → cash

Two 1,000 bu corn lots with identical `valueCentsPerUnit: 460`, `grade: 'US No. 1'` and harvest reports, differing only in moisture/temperature/wet hours, were sold with `sell_spot`:

| Case | Moisture / temp / hours | `mycotoxinRiskIndex` | `effectiveGradeForLot` | `settlementGradeCapForLot` | Effective price | Paid qty | Gross | Drying fee | Net cash |
|---|---|---|---|---|---|---|---|---|---|
| Dry-held | 13% / 20 °C / 0 h | 0 | US No. 1 | `{US No. 1, 0, false}` | 460 | 1,000 | 460,000 | 0 | 458,850 |
| Wet-held | 20% / 25 °C / 48 h | 86.4 | `sample` | `{sample, 86, true}` | 391 | 932.5 | 364,608 | 30,000 | 333,757 |

The wet-held sale cost **125,093 c** (≈ $1,250.93) versus dry-held: sample-grade haircut (391 vs 460), 6.75% scale shrink and a 30,000 c drying charge. The risk reaches grading and settlement.

`get_storage_status` on the wet lot returned:

```json
{"lotId":"A-WET-STORE","moisturePct":20,"wetHoldingHours":48,"wetHoldingLimitHours":24,"mycotoxinRiskIndex":86.4,"siloHeatingRisk":false,"sampleGradeSuspected":true,"status":"wet_limit_exceeded"}
```

## Verdict for this stage

**Working.**

- `mycotoxinRiskIndex` has live settlement callers, not just readouts.
- Wet holding accrues in a real tick, crosses the 50 threshold, and produces the `sample` grade and 15% haircut at sale.

## Suggested fix

- No functional fix needed for the core mechanic. Recommended hardening: expose the `mycotoxinSampleGradeThreshold` in `get_observation` (it is already published by `get_storage_status`) so an agent can plan the dry/hold decision without opening the storage tool.
