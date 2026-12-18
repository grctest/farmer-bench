# Stage 5 — Management practices: best and worst

Verdict: **partially functional**. Evidence: source-verified.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `plant_field`, `harvest_field`, `manage_forage` (`mow_forage`/`rake_forage`/`bale_forage`), `fertilise_field`, `scout_field`, `manage_harvest`. |
| Reachable | pass | work orders bind machine/operator or queue; machine scopes enforced. |
| Executed | pass | `applyForageWorkOrderCompletion`, `applyCropWorkOrderCompletion` settle state. |
| Effective | partial | seedbed/depth/inoculation and cutter calibration settle; regrowth/cure forecast seams incomplete (AF-26-01, AF-26-05). |
| Observable | partial | generic work-window and field status exist; no hay cure-window outlook. |
| Settled/durable | pass | blocked work requeues with actionable codes; no pay-and-forget. |
| Repeatable | partial | second cut unreachable in default zoned mode. |

## Evidence matrix

| Claim | Source symbol / location | Class |
|---|---|---|
| Prepared seedbed, downforce, depth at planting | `crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; `crop-zone-commit.ts#zoneStandPlanterParity` | source-verified |
| 17.5 lb/ac seed rate converted to population | `seed-populations.ts#seedRateSeedsPerAcre`; `registry-work-order-planting.ts:1061`; 3.5 M seeds/ac planted vs 1.5–6 M band | source-verified |
| Stand fraction in realised yield | `crop-completion.ts:1025-1026`; `crop-zones.ts:503-528` | source-verified |
| pH-correct field | `soil.ts#applyLime`, `soil-grading.ts#limeStaleStatus` | source-verified |
| Forage cutter is crop-scoped, generic combine rejected | `catalog/data/equipment.json` mower `crop_scope:['alfalfa','cover_mix']`, capabilities `mow_forage`/`rake_forage`; `scheduler/machine-capability.ts:522-554` `cropScopedOperation` covers mow/rake/bale | source-verified |
| Cutter calibration / condition affects bale quality | `forage.ts#forageBaleQualityFactor` (0.75–1 from machine condition + completed fraction) | source-verified |
| Wet/frozen seedbed blocked, traffic override priced | `registry-work-order-harvest.ts` `trafficOverride`; `weather.ts#frostPlantingGate`, `#frostHarvestGate`; `soil.ts#isTrafficable` | source-verified |
| Cutting into approaching rain graded | `forage.ts#advanceCuring` rain hits; `crop-completion-harvest.ts:778-788` rain damage; `forage.ts#foragePriceFactor` rained-on haircut | source-verified |
| Wet baling hard refusal ≥22 % | `forage.ts#WET_BALING_SEVERE_MOISTURE_PCT`, `#baleForage` code `WET_BALING_COMBUSTION_RISK` (1015-1017) | source-verified |
| Blocked work recoverable | `registry-work-order-forage.ts#forageBaleBlockedNotice` (resumable, windrow retained); `forage.ts#forageBaleBlockedNotice` | source-verified |
| Cure-window forecast before committing cutter | **absent** — see AF-26-05 | source-verified |

## Complete trace

- **Exposed/schema**: `manage_forage` order group; crop-scope machine arguments
  validated in `machine-capability.ts#machineCapabilityVerdict` shared by tool
  activation and scheduler dispatch.
- **Reachable/executed**: `plant_field`/`harvest_field` fan out to zoned
  orders on zoned fields; `registry-work-order-forage.ts` books mow/rake/bale
  with cut-window checks (`forageCutWindow`, `forageCutBlockReason`).
- **Effective**: seedbed/establishment, lime, cutter condition, rain and
  moisture all change persisted state; regrowth after a cut exists only on the
  whole-field perennial branch (`crop-completion-harvest.ts:429-451`), not on
  the default zoned branch (AF-26-01).
- **Observable/recoverable**: `FORAGE_BALE_BLOCKED`, `STORAGE_FULL`,
  `PREREQUISITE` keep the windrow and name the next tool; work windows emit
  specific codes. No cure forecast (AF-26-05).
- **Settlement/NAV**: bale posts storage cost and inventory lot; combustion
  posts a balanced loss; NAV reads inventory and perennial/growing buckets.
- **Repeatability**: second cycle blocked by AF-26-01.
- **Findings**: AF-26-01 (Critical, shared), AF-26-05 (Medium).
