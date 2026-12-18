# Stage 1 — Identity and profile

**Verdict: fully functional.** Evidence: **source-verified**.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| E — Exposed | One `PEST_PROFILES` entry keyed `fusarium_head_blight`; no alias/duplicate registration | source-verified |
| R — Reachable | `profileForCropState` selects it for `winter_wheat`/`barley` at `flowering`; `pestProfileForCrop` delegates and is used by `scout_field` | source-verified |
| X — Executed | `scout_field` → `pestProfileForCrop` → `profileForCropState` in handler | source-verified |
| F — Effective | Profile magnitudes drive pressure (`baseTempC`, `degreeDayThreshold`, `leafWetnessThresholdHours`), advisory economics and the harvest floor | source-verified |
| O — Observable | `scout_field` publishes `epidemiology.profileId/profileName`; `pestProfileDisclosure` labels provisional profiles | source-verified |
| S — Durable | Profile is a frozen module constant; not state-mutated | source-verified |

## Complete trace

- **Public tool/action and schema:** `scout_field` (`field_work`, phase `*`,
  action `scout`), registered at order 17.5 in
  `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; schema via
  `schemaWithExtraArgs('scout_field','field_work', …)` with `field_id`/`fieldId`
  and optional `zone_id`/`zoneId`. `spray_field` is the companion mutation.
- **Registration/availability:** `TOOL_REGISTRY` assembled in
  `tools/registry.ts`; uniqueness enforced by `TOOL_BY_NAME` throwing on a
  duplicate (`:908-917`); `providerVisibleTools()` (`:968-970`) admits it
  (no `placeholder`/`agentSafe:false`); `availableToolsForState` (`:1054-1088`)
  applies phase and domain gates — neither tool carries a hidden prerequisite.
- **Handler:** `scout_field` handler at `field-work.ts:705-1027`; calls
  `pestProfileForCrop(stand.cropId, scopedComponents, { stage: stand.stage })`
  at `:763` (delegates to `profileForCropState`, `field-work-advisory.ts:97-113`).
- **Engine mutation:** none to the profile; scouting writes a bounded
  `scoutingHistory` row (`:916-955`).
- **Scheduler/Night caller:** not applicable to identity; the profile is read
  by the agronomy tick and harvest completion (stages 2 and 4).
- **Persisted state/invariants:** `field.cropStand.cropId/stage` is the input;
  `PEST_PROFILES` is a module constant. `assertStateInvariants` validates stand
  bounds generally; no pest-profile invariant is needed for an immutable table.
- **Observation/alert:** `epidemiology` block (`:824-840`, `:1013`) carries
  `profileId` and `profileName`; `pestProfileDisclosure`
  (`observe-alerts.ts`) labels provisional profiles — FHB is not provisional.
- **Ledger/NAV settlement:** none at this stage; scouting is paid separately
  through the info-economy path (`scout_field_visit`), not by the profile.

## Entity check

`src/farmbench/engine/pests.ts:412-426`:
`id 'fusarium_head_blight'`, `kind 'disease'`,
`cropIds ['winter_wheat','barley']`, `baseTempC 5`, `upperTempC 30`,
`degreeDayThreshold 400`, `leafWetnessThresholdHours 15`,
`actionThreshold 0.16`, `treatmentCostCentsPerAcre 2400`,
`treatmentEfficacy 0.6`, `maxYieldLossPct 0.3`,
`susceptibleStages ['flowering']`. All ten entity magnitudes match the prompt.

`profileForCropState` (`pests.ts:517-564`) excludes provisional profiles by
default, honours `susceptibleStages`, and uses insertion order as the
deterministic tie-break; a persisted `settledProfileId` wins even outside the
stage (so a loss booked earlier still settles). `treatmentProfileForGuild`
(`:586-618`) resolves the same profile by controlled guild for pricing.

Finding FH-08 (Low, scouting level): `BENEFICIAL_PROFILES` has no entry whose
`targetPestIds` includes `fusarium_head_blight`, so the "beneficial release"
enabling route is not available for this disease; see stage 8.
