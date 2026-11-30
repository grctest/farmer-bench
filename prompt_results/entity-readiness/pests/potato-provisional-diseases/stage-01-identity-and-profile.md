# Stage 01 — Identity and profile — Potato PVY and blackleg (provisional)

**Stage verdict:** partially functional. **Entity:** `potato_pvy / potato_blackleg` on potato. **Evidence:** source-verified unless a row says otherwise.

Persona/frame (analytical only, no runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening scenario, horizon **365 days / one crop year**; a second season is assessed by source arithmetic only. No dispatcher probe, `bun test`, full check chain, or live model provider was run (the prompt permits a probe only with explicit operator authorization, which was not given). Evidence labels: **source-verified** = direct read of current `src/`, `lat.md/`, `README.md`, `CHANGELOG.md`; **committed-artifact** = dated checked-in claim, not proof of today's behaviour; **runtime-probed** = none in this pack; **historical** = predecessor pack retained for finding ids only. Source-derived arithmetic may establish an impossibility; it cannot establish runtime success.

## Complete trace

| Trace field | Current source reality |
|---|---|
| Public tool/action + exact schema | `scout_field` (field_work, action `scout`, phase `*`; `fieldId`/`field_id`, optional `zoneId`/`zone_id`; no economy args). Tool names are unique by construction (`registry.ts:635-645`) and non-placeholder tools are provider-visible (`:741`). |
| Registration / availability | `field-work.ts:441-449`; phase `*` makes it open in all four phases; no inventory/cash/certification prerequisite for the read. |
| Handler | `field-work.ts#invoke:449-695`; profile chosen by `pestProfileForCrop` (`:497`) and returned as `epidemiology.profileId` / `treatment.profileId` (`:628`). |
| Engine mutation | Read-only for identity; `PEST_PROFILES` (`pests.ts:98-254`) is a static registry; the handler appends a `scoutingHistory` entry (`:631-644`). |
| Scheduler/Night caller | None for identity itself; `agronomy.ts#advanceAgronomy:1453-1455` persists pressure/wetness nightly. |
| Persisted state / invariants | `field.scoutingHistory` capped at 12; `invariants.ts:583-604` bounds seedbank and spray resistance. |
| Observation / alert | `pestObservationAlerts` (`pests.ts:352-404`) publishes `pest:threshold:<field>:<profile>` with `enablingTool: spray_field`. |
| Ledger / NAV settlement | No cash posted by identity; profile cost/efficacy booked only at harvest via `crop-completion-harvest.ts:1072-1079`. |
| Exact source symbols | `pests.ts#PEST_PROFILES:192-222`, `#profileForCropState:264`, `field-work-advisory.ts#pestProfileForCrop:88`, `field-work.ts#scout_field:443`. |

## Evidence matrix

| Claim | Status | Evidence class | Source |
|---|---|---|---|
| Profile key exists with published band | PASS | source-verified | pests.ts#PEST_PROFILES:192-222 (420/360 degree-days; 12/14 h wetness band, 3800¢, 0.55, 0.3) |
| `cropIds` contains every advertised host | PASS | source-verified | pests.ts:192-222 -> potato |
| `susceptibleStages` gate live pressure | PASS | source-verified | agronomy.ts:538-553; profileForCropState:297-302 |
| Scouting exposes state-derived profile | PASS | source-verified | field-work.ts:497,628,681 |

## Findings raised by this stage

- **F06 (High)** — Provisional potato diseases have no live pressure or grade channel (full entry in `findings-and-fixes.md`).
- **F01 (High)** — `settledPestProfileId` is read but never written in production (full entry in `findings-and-fixes.md`).
- **F02 (High)** — Published per-acre treatment cost is advisory, not the posted charge (full entry in `findings-and-fixes.md`).
- **F07 (Medium)** — First-match late-blight path shadows both provisional profiles (full entry in `findings-and-fixes.md`).
- **F08 (Medium)** — No beneficial targets the provisional potato guilds (full entry in `findings-and-fixes.md`).
- **F05 (Low)** — Audit prompt/design "advisory-only" premise is stale for four helpers (full entry in `findings-and-fixes.md`).

## Resolved / now-fixed items relevant to this stage

- **Advisory-helper status corrected (source-verified + committed-artifact).** Prior reports called `pestLossBand`, `pestTreatmentDecision`, `projectResistanceTrajectory` and `economicThresholdPressure` dead advisory helpers. Current source gives them live callers: `pests.ts#pestSettlementEconomics:428` -> `crop-completion-harvest.ts:1075`; `pests.ts#pestObservationAlerts:389` -> `observe-views.ts:2693`; `agronomy.ts#fieldMoaResistance:332`; `wildlife.ts#economicThresholdForSpecies:318`. Only `pestDegreeDayPressure:543` and `pestDailyGrowth:682` remain caller-free. `lat.md/precision-agronomy.md:45-47` and `CHANGELOG.md:5` already state this; treat the prompt's "all five advisory" premise as stale reference, not a source defect.
- **Single profile authority (source-verified).** `pests.ts#profileForCropState:264-311` is used by scouting (`field-work-advisory.ts#pestProfileForCrop:88`), crop zones (`crop-zones.ts:1494`), harvest (`crop-completion-harvest.ts:931,1062`) and agronomy (`agronomy.ts:611`); it excludes `provisional` profiles, honours `susceptibleStages` and uses insertion order as the deterministic tie-break. The former separate insertion-order `.find` scan is gone.

## Entity note

Two distinct provisional profiles: advisory visibility is honest; no live settlement is claimed.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **identity and profile**, the current source is fully functional at the source-wiring level: `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`. The entity-level caveat (V-03/F03 (Degree-day band is advisory-only in the live settlement path)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
