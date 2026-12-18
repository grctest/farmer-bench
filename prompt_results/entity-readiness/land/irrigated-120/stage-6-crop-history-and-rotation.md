# Stage 6 — Crop history and rotation memory

**Stage verdict: Fully functional (technical).** Four-season field/zone history persists and changes the next crop's seed quality; repeated corn is penalised and legume/alfalfa/cover predecessors return a real credit. One additional helper is dead but redundant.

## Persona / evidence

Seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days. Source-verified; no runtime probe.

## Complete trace

- **Public tools:** `get_field_status` publishes `weedRisk` with rotation/seedbank advice and a three-season projection; `record_crop_plan`, `set_tillage_system`, planting work-order tools (`plant_field`, zoned planting).
- **Registration / availability:** field-work/observe entries; planting tools phase M/A/E; dry-run on field work.
- **Engine:** `field-history.ts#withFieldHistory` (24, bounded to last four seasons), `#withFieldHistoryOncePerCropYear` (92), `#cropHistorySequence` (102), `#yearsSinceHistoryCrop` (110), `#rotationAcceptance` (149) with 0.12·interval gap and 0.04/yr consecutive capped 0.15, floor 0.7; `#rotationDiversityIndex` (214) returns `undefined` for empty history; `zoneHistoryKey` (255) maps `fieldId:zoneId`; `withFieldZoneHistories` (593) writes zone histories. `crop-quality.ts#ROTATION_INTERVAL_YEARS` (1680) sets 3 years for potato/sugar-beet/dry-bean/alfalfa, 2 for canola/sunflower, 1 for corn/soybean, 0 for cover mix.
- **Live callers:** `plantingRotationQuality` (`field-history.ts:638`) is called by `registry-work-order-planting.ts:1537,2112` and its result is stamped into `effectData.seedQuality` (`Math.min(1, predictedSeedQuality × rotationQuality)`, lines 1570/2123), which `applyPlantCompletion` consumes. `rotationAcceptance` also enforces optional `strict` policy (`ROTATION_REJECTED` at 1514–1534). Legume credit: `legumePredecessorQualityCredit` in `field-history.ts:655` and `crop-zones.ts#legumeNCreditForCrop`. `withFieldZoneHistories` is called at zone creation (`field-zones.ts:502`) and zone harvest (`crop-zone-commit.ts:251`).
- **Dead-but-redundant helper:** `field-history.ts#withPlantingHistoryQuality` (663) has no caller; its `initialQuality` field is never read. The equivalent effect is achieved through the planting tool's `seedQuality` effect, so this is Low drift, not a broken loop.
- **Scheduler / Night:** carry-over `plowObligationResumeDecision` holds a paused plant order while `PLOW_OBLIGATION_HISTORY_MARKERS` are open; Night `advanceFinancialLifecycles` handles expiries.
- **Persisted state / invariants:** `FieldState.fieldHistory`, `zoneHistories`, `zones`; `assertHistoryAndGradedLots` bounds history and `assertHistoryAndGradedLots` in the hub.
- **Observation / ledger / NAV:** rotation readiness projected in `observe.ts#v6ObservationViews`; `rotationDiversityAdvisory` reports basis markers; no caller-supplied history is trusted.

## Evidence matrix

| Claim | Source | Class |
|---|---|---|
| Four-season bound, acceptance constants, diversity semantics | `field-history.ts#withFieldHistory/#rotationAcceptance/#rotationDiversityIndex` | source-verified |
| Rotation changes next crop seed quality | `registry-work-order-planting.ts:1537–1570,2112–2123` | source-verified |
| Zone histories keyed `fieldId:zoneId`, written at zone harvest | `field-history.ts#zoneHistoryKey/#withFieldZoneHistories`; `crop-zone-commit.ts:251` | source-verified |
| Dead redundant helper | `field-history.ts#withPlantingHistoryQuality` (no caller) | source-verified (Low, not reported as finding) |

**Findings:** none material for this entity (L-04 zone-history lag tracked in `findings-and-fixes.md` as a caveat).
