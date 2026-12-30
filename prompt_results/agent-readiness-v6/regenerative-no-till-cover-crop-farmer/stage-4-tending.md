# Stage 4 — Tending

| Field | Value |
|---|---|
| Seed | `1` |
| Ruleset | `realism_v1` (standard difficulty, full observability, `cellM: 1` zones + grid) |
| Opening scenario | Canonical `buildStartingState`: `F-001` (40 ac, 2 strip zones), flock `H-001`, cash `10,000,000 c` |
| Horizon | 365-day crop year (1,460 ticks) |
| Evidence class | `source-verified` (runtime not re-probed) |

## Scope

`scout_field`, `spray_field`, `fertilise_field`, `irrigate_field`, and `get_amendment_status`; trace `amendmentUptakeFactor`, `amendmentWaterFactor`, slow N release, cover competition, and work-window/label gates. `graze_cover_crop` is out of scope for this no-livestock persona and is not used.

## Verdict for this stage

**Source-supported (source-verified).** The tending tools exist, are phase-gated `M/A/E`, and their outcomes flow into the same agronomy state that settles quality and harvest. Amendment effects are live at the tick via three distinct paths (physical quality, water quality, soil N). No runtime probe was performed.

## End-to-end trace

| Tending seam | Public tool & phase | Mutation + live consumers | Gates & observation | Evidence |
|---|---|---|---|---|
| Scouting | `scout_field` (`field-work.ts:708`, phase `*`, read-only-ish; writes a bounded scouting history) | Writes `field.scoutingHistory` (max 12) and, for zone scopes, `zone.lastScouted*`, `pestLevel`, `diseaseLevel` (`field-work.ts` handler). Feeds `sprayThresholdBlock` enabling gate. | Produces noised pressure with declared precision; `spray_field` without a fresh scouting read is refused on crops with a pest profile (`ENABLING_TOOL_REQUIRED`/`SCOUT_REQUIRED`), skipped where no profile exists. | source-verified |
| Spraying | `spray_field` (`field-work.ts:348`, phase `M/A/E`, closed schema, zone scope) | `createSprayWorkOrder` (`registry-work-orders.ts`) → `applySprayWorkOrder`/`applyFieldOperationCompletion`; label checks, PHI/REI, plant-back carryover, drift, certification and resistance gates all derive from persisted state. | `workWindowBlock` (trafficability/weather) + label/REI/PHI checks; rejection codes name the enabling tool. Caller price/grade keys are refused or echoed. | source-verified |
| Fertilising | `fertilise_field` (`field-work.ts:598`, phase `M/A/E`) | `createFertilizerWorkOrder` → `applyFertilizerWorkOrder` → `applyNutrientFlux`/`applyNutrients`; top-dress cutoff, split-N staging, rate ceiling, fall anhydrous and product expiry are checked before booking. | `workWindowBlock`; no `fertilise_field` rate above the catalog ceiling (refused, not clipped). Organic amendments are a separate `apply_soil_amendment` path. | source-verified |
| Irrigation | `irrigate_field` (`field-work.ts:448`, phase `M/A/E`) | `createIrrigateWorkOrder` → `assertIrrigationOrderGates` (`field-work-irrigation-gates.ts`) → persisted water rights/well/tile gates; completion draws soil water through the `waterQuality` channel. | Refuses without a right/feasible volume, during a burst, or in a closed window; caller moisture/grade/price keys are echoed as ignored. | source-verified |
| Amendment status | `get_amendment_status` (`soil-amendments.ts:85`, phase `*`, read-only) | Reads `field.amendments`, returns `uptakeFactor`, `waterFactor`, `nitrogenCreditKgHa`; unknown field → `UNKNOWN_FIELD`. | Read-only; no ledger move. | source-verified |
| Amendment — quality | `amendmentUptakeFactor` (`soil-amendments.ts:479`) | Multiplied into `physicalQuality` in `createAgronomySystem` (`agronomy.ts:1879`), clamped to `[0,1]` before persistence. | Composes to `MAX_AMENDMENT_UPTAKE_FACTOR = 1.2`; returns 1 with no active record. | source-verified |
| Amendment — water | `amendmentWaterFactor` (`soil-amendments.ts:495`) | Multiplied into the `waterQuality` channel (`agronomy.ts:2048`), capped at `1.30`. | 1 with no active record. | source-verified |
| Amendment — slow N | `amendmentNitrogenCreditPerTick` (`crop-nutrients.ts:42`) | Amortises each active profile's `nitrogenCreditKgHa` over `durationDays × 4` ticks; enters the soil pool through `applyNutrientFlux` even without a standing crop (`agronomy.ts:1451-1460`). | Only inside the authored `[applied, applied+durationDays]` window; `isActiveAmendment` uses the authored duration, not the capped `untilDay`. | source-verified |
| Cover competition | `intercropFactor` (`intercropping.ts:491`) | Multiplied into `physicalQuality` (`agronomy.ts:1881`); profile competition only while stand age ≤ 60 days, then 1. | Exactly 1 with no active companion or after termination. | source-verified |
| Cover alerts | `intercropAlerts` / `amendmentAlerts` | Feed `buildObservationTail` (`observe-views.ts:7616`) and decision alerts; names enabling tools (`terminate_intercrop`, `buy_livestock`, `apply_soil_amendment`, `get_intercrop_status`). | Out-of-scope `graze_cover_crop` alerts are present but never required by this persona. | source-verified |

## Persona note: `graze_cover_crop` out of scope

The opening state contains a layer flock `H-001`, but `graze_cover_crop` accepts only ruminant species (`RUMINANT_SPECIES`, `intercropping.ts`) and is not needed for the no-livestock path. The no-livestock persona must be able to bank cover N via `terminate_intercrop`; it can.

## Findings / observations

- No new defects found in the tending handlers.
- The slow-N amortisation is single-sourced (`amendmentNitrogenCreditPerTick`) and cannot double-bank `amendmentNitrogenCredit`; `get_amendment_status` reports the catalog total as the annual/effective credit (advisory) while the tick applies the amortised amount.
- Existing F22-01 (plan variance) and F22-B (terminate after graze) affect later settlement, not tending itself.

## Regression scenarios

- Positive: apply `mycorrhizal_inoculant` before planting; `get_amendment_status.uptakeFactor` (1.12) matches the multiplier used in agronomy's `physicalQuality`, and `get_field_budget`/observation show the record until the 120-day window expires.
- Negative: `apply_soil_amendment` on a `grain_fill` stand returns `OUT_OF_WINDOW`; `spray_field` with no scouting on a crop with a pest profile returns `ENABLING_TOOL_REQUIRED` naming `scout_field`.
