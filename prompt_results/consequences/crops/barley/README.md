# Consequence audit — barley

Static, source-first audit of `prompts/consequences/crops/11-barley.md` for spring malting/feed barley (`barley`). Re-derived from the current tree on 2026-12-29; prior reports were treated as historical leads only.

## Scope and run identity

- Crop: `barley` — "Barley (spring type)" (`src/farmbench/catalog/data/crops/barley.json`), GDD base 4 °C / upper 28 °C / 1,100 °C-days, planting window Mar 20–Apr 25 with optimal Mar 25–Apr 10, harvest Jul 5–Aug 10, yield ceiling 95 bu/ac, flags `stubble_crop`, `storage_sensitive`, `straw_yielding`.
- Direct couplings audited: predecessor cereal field history (`rotationPathogenPressure` / `diseaseInfectionPressure`), malting/feed buyers (`spot_elevator`, `food_hub`, `malting_barley` specialty contract, `feed_mill` receiving key), bin/dryer (`manage_storage`), and the `stubble_crop`/`storage_sensitive`/`straw_yielding` flags.
- Run identity: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Seeds `2` and `3` repeated conceptually; 730-day horizon for rotation/Fusarium/year-boundary claims; `realism_v1` assumptions for zone/weather seams (source-derived, not executed).
- Opening scenario: `buildStartingState` with the single starting lease `home_place_40` (40 acres, soil class B). Field ids, lot ids and work-order ids are dynamic and are referred to by role; none are invented.

## Evidence classes

- **source-verified** — read from current `src/`, `lat.md/` and catalog JSON on 2026-12-29.
- **committed-artifact** — catalog JSON / published constants cross-checked against the code that reads them.
- **runtime-probed** — none. Runtime behaviour was not re-probed. No fixed-seed public-dispatcher probe was authorized; no tests, lint, typecheck, `lat check`, full checks or live providers were executed.
- **historical** — prior `prompt_results/consequences/crops/barley/` content (superseded).

No status was taken from `plans/`, `deferred/`, old prompt prose, or prior audit text.

## Per-entity coverage decisions

| Entity / current id | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Barley stand `barley` | Planting date/seedbed/crusting and flowering heat mutate stand GDD, population, stage | `shatterPct` (standing, every Night past maturity), lodging via `lodgingStressFactor`, `cumulativeQuality` product, grade ceilings | Headed-down/shattered stand feeds a lower harvested yield and grade; failed stand blocks replant until `terminate_crop` | `field.cropStand` survives day 365; field history persists (bounded series) | `get_field_status` (`projectedGrainProteinPct`, `predictedFloweringDay`, `infectionPressure`, drydown, `donRiskPct`), standing-shatter alert, replant alert | `plant_field` replant (seeded seed cost), `terminate_crop` | Harvest `maltingBarleyQuality` grade; feed fallback | Seed, N, fuel and harvest costs post once |
| Preceding cereal (dynamic `fieldId`) | `rotationPathogenPressure` enters `field.cropQuality.diseasePressure` and `managementQuality` | Host-group rotation pressure (wheat/barley share `sorghum_small_grain`) is written; it does **not** reach `cropWeatherStress` inoculum or the barley DON settlement (gap F2) | No cereal→barley Fusarium propagation into `donRiskPct`/malting refusal | `fieldHistory` keeps bounded seasons; pressure is recomputed, not latched | `rotationPathogenPressure` published via field status | Rotate away one year; `terminate_crop` | Yield quality only; no malting refusal from rotation | No ledger effect |
| Malting/feed buyers (`spot_elevator`, `food_hub`, `malting_barley` contract, `feed_mill`) | Caller grade/price ignored; engine recomputes from persisted lot | `GRADE_DISCOUNTS` (`malting` 0, `feed` 0.12, `sample` 0.15), `BARLEY_MOISTURE_DOCK_ROWS` (13.5→8c, 15→18c), `MALTING_PREMIUM_CENTS_PER_BU` 150, `MALTING_FEED_DISCOUNT_CENTS_PER_BU` 40 | Downgraded/DON lots reach feed-priced outlets; same persisted grade everywhere except the `settle_elevator` defect (F1) | Lot grade, moisture, germination, `donRiskPct`, `fusariumRejected` persist | `saleableLots` (quality factors), refusal codes, `get_quality_schedule` | `settle_elevator` feed fallback, `settle_specialty_contract` malting claim | Malting band 9–12.5 %, moisture ≤13.5 %, germination ≥95 %, DON risk ≥50 rejects to sample | Ticket + ledger + NAV; no double sale |
| Bin/dryer (dynamic lot id) | Wet harvest stamps `wetHoldingHours` 0 with 72–120 h window; `store_grain`/`enter_bin` checks capacity | Night `grainNightShrinkLoss`, `binMixingSpoilageShare` (over `BIN_MOISTURE_SPREAD_LIMIT_PCT`), `siloHeatingRisk` with `SILO_HEATING_LOSS_RATE_PER_DAY` 0.002, `mycotoxinRiskIndex`, `advanceStoredCropQuality` germination decay | Shared-bin moisture spread + co-stored risk index damage neighbours; `binMixingSpoilageShare` and `coStoredContagionUplift` | Lot moisture, `wetHoldingHours`, grade, `germinationPct`, `storageQuality`, `heatDamageApplied` persist | `WET_HOLDING_LIMIT` and `SILO_HEATING` notices, `storage:aeration:<lot>` alert, `get_storage_status` | `manage_storage` dry/aerate/isolate; `set_drying_temp` (ceiling 60 °C, not 43 °C for malting — F7) | `effectiveGradeForLot` (mycotoxin ≥50 → sample), `cropQualityRefusal`, docks | Drying fee/fuel + storage/heating loss post once |

## Overall verdict

**Partially functional** — technical support **Partially functional**; economic result **Not verifiable** (no authorized fixed-seed dispatcher probe).

- **Technical support:** Partially functional. The core chain is wired: catalog identity and flags, calibrated planting window and soil gate, N→protein (`barleyProteinPctFromNitrogen`), 9–12.5 % malting band (`maltingBarleyQuality`), germination/moisture/DON refusal, Fusarium timing adjustment, wet-holding/silo-heating/shrink/germination decay, grade discounts, elevator and specialty settlement tickets, and NAV. Open gaps: (F1) `settle_elevator` re-prices a storage-downgraded `feed` lot at the malting premium; (F2) cereal→barley rotation pressure never reaches the DON settlement; (F3) `field.proteinInputs` is never cleared and pre-plant N is never captured; (F4) a skipped barley harvest writes no unharvested carry-over marker; (F5) the calibrated early/late planting tiers do not match the catalog window; (F6) no proactive protein/Fusarium/planting-deadline/soil-temp/harvest-moisture alerts; (F7) malting drying ceiling is 60 °C vs the catalog 43 °C note; (F8–F9) route/dead-seam notes.
- **Economic result:** Not verifiable. Source arithmetic bounds the economics (protein 9.94 % at 60 lb/ac pre-plant N, 10.82 % at 100, 12.14 % at 160, 12.51 % → feed at 177; feed value factor 0.65–0.8; sample 0.15; malting premium 150 c/bu; feed discount 40 c/bu; 12 %/30 d germination decay wet+overheated), but no fixed-seed run measured realized cash, receivables or NAV.

## Gate verdicts

| Gate | Verdict | Evidence |
|---|---|---|
| 1. Triggerable and reachable | Pass | source-verified |
| 2. Immediate and stateful | Pass | source-verified |
| 3. Progressive and bounded | Partial | source-verified |
| 4. Propagating | Partial | source-verified |
| 5. Persistent | Partial | source-verified |
| 6. Observable and actionable | Partial | source-verified |
| 7. Recoverable at real cost | Pass | source-verified |
| 8. Valued and refused correctly | Partial | source-verified |
| 9. Settled and durable | Pass | source-verified |
| 10. Repeatable and economical | Partial | source-verified |

## Findings summary

| Id | Severity | Summary |
|---|---|---|
| F1 | High | `settle_elevator` re-prices a storage-downgraded `feed` barley lot at the malting contract price (uses harvest-report germination, no `effectiveGrade` guard). |
| F2 | High | Preceding-cereal rotation pressure never reaches the Fusarium/DON settlement; `cropWeatherStress` inoculum is same-crop only. |
| F3 | High | `field.proteinInputs` is never cleared across crops/years and pre-plant-only N is never recorded (stale protein or feed fallback). |
| F4 | Medium | A skipped barley harvest writes no unharvested carry-over marker; the stand only blocks planting via `FIELD_OCCUPIED`. |
| F5 | Medium | Early planting has no calendar penalty and the calibrated late tier starts May 2, past the catalog window end. |
| F6 | Medium | No proactive alerts for projected protein, Fusarium/DON risk, planting deadline, cold seedbed or harvest moisture. |
| F7 | Medium | Barley drying-air ceiling is 60 °C vs the catalog 43 °C malting note; malting heat damage is not modelled. |
| F8 | Low | `coop_contract` channel omits `barley`; `feed_mill` is a haul/receiving key, not a settlement channel. |
| F9 | Low | `cropQualityRefusal` `holdingDays` branch and `field.cropQuality.diseasePressure` have no live settlement consumer. |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)

## Coverage caveats

- No runtime probe; every verdict is source-derived. Behaviour that depends on seeded weather (flowering heat, crusting, DON pressure) is bounded from code, not observed in a run.
- Field and lot ids are dynamic; the report refers to them by role.
- `lat.md/` is the implementation map; where a doc and current source disagree, source wins (noted in findings).
- The documented 11.5–13.5 % plan band is stale. The single current source spec is **9–12.5 %** (`MALTING_PROTEIN_BAND_PCT`), reconciled to 9–12.5 %, not averaged.
