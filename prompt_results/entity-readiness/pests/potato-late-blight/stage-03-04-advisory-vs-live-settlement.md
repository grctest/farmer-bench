# Stages 3-4 - Advisory-only helpers vs the live settlement path (potato late blight)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**. Caller counts from `src/` (tests excluded).

## Stage 3 - The advisory-only trap

| Helper | Definition | Production callers | Classification |
|---|---|---|---|
| `pestDegreeDayPressure` | `pests.ts:905` | `field-work-advisory.ts:232`, `observe-alerts.ts:2073`, `observe-views.ts:2698` | Advisory only |
| `pestDailyGrowth` | `pests.ts:1062` | none | Dead export (Low, shared with the pest engine) |
| `pestLossBand` | `pests.ts:1132` | `pestSettlementEconomics` (`pests.ts:730`), `pestTreatmentDecision` (`:1003`), `observe-views.ts:2702` | Has a settlement consumer |
| `projectResistanceTrajectory` | `pests.ts:1192` | none | Advisory only |
| `pestTreatmentDecision` | `pests.ts:963` | `pestObservationAlerts` (`:684`), `field-work-advisory.ts:176`, `info-economy.ts:711` | Alert/advisory |
| `diseaseInfectionPressure` | `pests.ts:869` | `crop-zones.ts:1947` (live), `pests.ts:915` | **Live** |
| `advancePestPressure` | `pests.ts:87` | `agronomy.ts:914` (live) | **Live** |
| `potatoBlightPressure` | `crop-quality.ts:63` | `agronomy.ts:1515` (live, Night) | **Live** and separate from the profile |

The first-match infection path precedes the provisional PVY/blackleg entries (stage 1 table). No claim here treats the degree-day band as settled loss; the potato harvest band is `potatoBlightTimingAdjustment` (`crop-quality.ts:2000`), and the `explain` block does not even list a potato degree-day band (`observe-views.ts:2692` lists only corn rootworm and fusarium).

For `potato_late_blight` the prompt's check "the first-match potato infection path precedes the provisional PVY and blackleg entries" holds: `pests.ts:422` < `442` < `457` and the selection tie-break is insertion order.

## Stage 4 - Live settlement path

| Gate | Evidence | Result |
|---|---|---|
| **Exposed** | `spray_field` (`field-work.ts:369`), `harvest_field` (`:645`), `scout_field` (`:698`); single registry entry per action | Pass |
| **Reachable** | Spray needs a crop-protection lot (`registry-work-orders.ts:1990-2012`), a fresh scout (`field-work-resistance.ts:168-197`), no duplicate (`field-work.ts:439-459`), label rate and drift tolerance; `fungicide-blight` is potato-labelled (`application-constraints.ts:754-768`) | Pass |
| **Executed** | `createSprayWorkOrder` (`registry-work-orders.ts:1790`) -> `applySprayWorkOrder` (`crop-operations.ts:1329`); `potatoBlightPressure` runs in `createAgronomySystem` (`agronomy.ts:1513-1525`) | Pass |
| **Effective** | Persisted `field.cropQuality.blightPressure` (`agronomy.ts:1539-1542`, shape `crop-quality.ts:1131-1136`) feeds: `fieldPestQuality` (`agronomy.ts:1707-1709` `potatoBlightQuality`), harvest overlay (`crop-quality.ts:913-949` `potatoCureOutcome`), protectant window (`crop-completion-harvest.ts:981-999`), and the spray-window alert (`observe-alerts.ts:1316-1319`) | Pass |
| **Observable** | `scout_field` publishes `blightPressure` (noisy), `blightPressureSource: 'blight_cure_model'` (`field-work.ts:891-900`, `967-969`), plus the profile `epidemiology`; field observation publishes the potato cure forecast (`observe-views.ts:2903`) | Pass |
| **Settled** | Lot grade/value (`crop-quality.ts:913-949` -> `crop-completion-harvest.ts:1334-1357`), storage quality (`storability`) and cellar rot paths; ledger postings once | Pass |
| **Repeatable** | Potato can be planted, grown and harvested in 365 days; the next season reuses persisted resistance and rotation history | Pass (not runtime-probed) |

Key separation: the profile-based `stand.infectionPressure` is not the primary blight settlement input; the settlement reads `field.cropQuality.blightPressure` from `potatoBlightPressure`, with `1 - cumulativeQuality` only as a fallback when the field record is absent (`crop-quality.ts:914-916`).

## Verdict for stages 3-4

The live path exists, but it is a second model beside the audited profile (PB-1), so profile parameters are not consequential to potato grade.
