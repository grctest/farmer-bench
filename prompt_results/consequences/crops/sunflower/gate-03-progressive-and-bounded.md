# Gate 3 — Progressive and bounded (sunflower)

Run identity: seed `1`, ruleset `standard`, opening `baseline`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for the storage rows).

Required proof: *head rot, shatter, moisture and spoilage losses worsen with exposure under clamps and integer settlement.*

**Verdict: PASS with caveats (source-verified).** Every sunflower loss I traced is monotone in exposure and clamped; no path resets a loss to full value for free. The caveat is Gate 7: the one recovery that would remove moisture in bulk (drying) cannot run on an `lb` lot.

| Trace field | Record |
|---|---|
| Public tool/action and schema | `harvest_field`, `manage_storage` (`aerate`, `dry_batch`), `sell_spot`, specialty settlement; Night passes need no tool. |
| Registration and availability predicate | storage actions `M/A/E`; harvest `*`; specialty `M/A/E`. |
| Handler | `registry-work-order-harvest.ts#createHarvestWorkOrder`; `registry/storage.ts#storageToolEntries`; `markets-specialty.ts#specialtyMarketToolEntries`. |
| Engine mutation | `phenology.ts#advanceCropStandTick` (shatter, quality); `crop-completion-harvest.ts#applyHarvestCompletion` (moisture loss, shatter, bird, Sclerotinia grade, dockage); `market-system.ts` (Night shrink, heating, grade aging); `drying.ts#aerateGrainLot`. |
| Scheduler/Night caller | agronomy Night (stand + stored quality), market-system Night (wet clock, heating, grade). |
| Persisted state | `stand.shatterPct`, `stand.infectionPressure`; lot `moisturePct`, `grade`, `storageQuality.storageLossPct`, `wetHoldingHours`; ledger loss postings. |
| Observation/alert | standing-shatter alert at ≥5% (high at ≥15%), bird alert at ≥5% (high at ≥15%), head-rot alert at >0 pressure (high at ≥0.5), wet-limit and silo-heating notices. |
| Recovery action | Aerate (paid fan hours), spray, harvest early, net. |
| Buyer/disposal gate | grade and moisture gates at spot/direct/specialty; donation. |
| Ledger/NAV settlement | Night `storage`/`heating` loss entries; grade discount at sale; `computeNav` reads the reduced lot value. |
| Exact source symbols | `timing-curves.ts#shatterLossFactor` (699), `#standingShatterPct` (727), `#STANDING_SHATTER_MOISTURE_PCT` (720); `wildlife.ts#BIRD_DAMAGE_MAX_PCT` (435), `#BIRD_DAMAGE_PCT_PER_DAY` (438), `#birdDamagePctForExposure` (448); `harvest-moisture.ts#moistureCoupledHarvestLossPct`; `pests.ts#sclerotiniaDiseasePressure` (669); `crop-quality.ts#sclerotiniaTimingGrade` (2087); `drying.ts#grainNightShrinkLoss` (726), `#STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER` (618); `storage-logistics.ts#SILO_HEATING_OILSEED_THRESHOLDS` (1058), `#SILO_HEATING_LOSS_RATE_PER_DAY` (1130), `#binMixingSpoilageShare` (1217); `crop-quality.ts#grainGradeAfterStorageDays` (2838). |
| Evidence class | source-verified; catalog thresholds committed-artifact. |

Bounded progression (source arithmetic):

| Loss | Curve | Clamp |
|---|---|---|
| Standing shatter | `1 − days × (0.004 + dryness × 0.01)` at 20% basis → 0.4%/day, persisted as `max(prior, standingShatterPct(days))` | factor floored at 0 (~71 days to zero) |
| Bird exposure | 0.8%/day × (1 − netting remaining) | 30% maximum |
| Moisture-coupled harvest loss | 0.4 pts per point above safe, 0.5 per point below dry-shatter, 0.3 per delayed day | composed into `(1 − loss)` |
| Sclerotinia pressure | `clamp01(infectionPressure) × min(1, leafWetnessHours / 12)` | 0..1 |
| Sclerotinia grade | unsprayed ≥0.55 → sample (value 0.6); ≥0.3 → US No. 2 (0.85); sprayed → `clamp(1 − pressure×0.1, 0.9, 1)` | thresholds fixed |
| Bin shrink | `grainQualityDecayBu(qty, 1, 0.001) × 1.25` storage-sensitive | loss ≤ quantity |
| Silo heating | `grainQualityDecayBu(qty, 1, 0.002)` on oilseed-gated lots | loss ≤ quantity; gate 15% / 15 °C / 12 h |
| Bin-mixing spoilage | `min(0.25, (spread − 2) × 0.04)` | 0.25 |
| Stored grade aging | US No. 1 → No. 2 at 60 d, No. 3 at 120 d, sample at 240 d, days ×1.5 for storage-sensitive | ladder bounded at sample |

Integer settlement: `harvestToInventory` rounds harvested quantity (`Math.round`) and mints a whole-pound lot; later losses round in the lot's own unit and a partial sale can leave a fractional pound remainder, which the pound outlet accepts (`sellSpotLot` asserts precision against the lot unit). Every cash leg is `Math.round(quantity × price)`, so no settlement path mints a fractional cent.

Monotonicity and no free reset:

- A failed stand is written `stage: 'failed'` with `cumulativeQuality ≤ 0.02` and is never revived by weather (the tick returns the same stand at `stage: 'failed'`).
- Aeration can only move moisture toward the air equilibrium (`aerationEquilibriumMoisturePct`), clears the wet-holding clock only when the lot is actually dry (`clearWetClockIfDry`), and charges fan-hours to `utilities`.
- `dryGrainLot` resets the persisted storage-loss share only when a batch actually removes moisture; for an `lb` sunflower lot that function is unreachable (F1), so the only moisture recovery is aeration.

Caveats carried to other gates: bird and standing-shatter accrual are derived from days past maturity and only persist on the lot at harvest; an over-mature stand's NAV mark does not read either loss (F11).
