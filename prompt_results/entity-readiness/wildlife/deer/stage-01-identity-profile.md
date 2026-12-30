# Stage 1 — Identity and profile

## Stage verdict

**Fully functional (source-verified).** `deer` is a single, bounded, exported vertebrate profile with the prompt's exact season band, damage coefficient, aggregate cap, crop value and record caps. Runtime loading was not re-probed.

## Evidence matrix

| Gate / field | Evidence |
|---|---|
| Exposed — profile registry | `WILDLIFE_PROFILES` in [`wildlife.ts`](/workspace/farmer-bench/src/farmbench/engine/wildlife.ts:32) contains exactly one `deer` entry: `id: 'deer'`, `name: 'Deer'`, `crops: ['corn','corn_early','soybean','alfalfa','winter_wheat']`, `peakDay: 210`, `spreadDays: 150`, `vulnerableFromDay: 0`, `vulnerableToDay: 365`, `damagePerAnimalDay: 0.045`. `WILDLIFE_IDS` is `Object.keys(WILDLIFE_PROFILES)` (`wildlife.ts:126`), so order is deterministic. Evidence: `source-verified`. |
| Exposed — caps | `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4`, `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12`, `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30`, `MAX_WILDLIFE_DAMAGE_SHARE = 0.18`, `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100_000` in `wildlife.ts:174-192`. Evidence: `source-verified`. |
| Exposed — controls | `WILDLIFE_CONTROLS` (`wildlife.ts:131`) has `deer_fence` (targets `deer`, 5,200¢/acre, efficacy 0.78, 365 d, no habituation) and `repellent` (targets `deer`, `rabbit`, `goose`, 900¢/acre, efficacy 0.38, 30 d, 0.009/day habituation). `wildlifeControlCatalogue()` exposes ids, targets, cost, efficacy, persistence, habituation and `install_wildlife_control`. Evidence: `source-verified`. |
| Exposed — tools/schema | `wildlifeToolEntries` in [`registry/wildlife.ts`](/workspace/farmer-bench/src/farmbench/tools/registry/wildlife.ts:20) registers `scout_wildlife` (order 91.1, domain `field_work`, action `scout_wildlife`, phase `M/A/E`), `install_wildlife_control` (91.2, `field_work`, phase `M/A/E`, `schemaWithExtraArgs` declares `advisoryOnly: boolean`), and `get_wildlife_status` (91.3, `field_work`, phase `*`, `readOnly: true`). No placeholder or duplicate name exists in the registry; `providerVisibleTools()` and `exportToolSchemas()` use the same admission path. Evidence: `source-verified`. |
| Reachable — registration/availability | `TOOL_REGISTRY` is sorted once (`registry.ts:882`). `availableToolsForState` (`registry.ts:1092`) filters only by phase, `isAgentAdmitted`, `available`, `prerequisite`, `hire_contractor`, and `LIVESTOCK_ONLY_TOOLS`; the three wildlife tools carry no `available` or `prerequisite`, are not in the livestock-only set, and are admitted in `morning`/`afternoon`/`evening` (and `get_wildlife_status` in any phase, including read-only reflection). Evidence: `source-verified`. |
| Executed — handler | `scout_wildlife` reads `fieldId`/`field_id`; `install_wildlife_control` reads `fieldId`/`field_id`, `controlId`/`control_id`, `advisoryOnly`; `get_wildlife_status` reads `fieldId`/`field_id`. `invokeTool`/`invokeToolCore` normalize keys (`normalizeToolArgKeys`) and validate the closed schema (`validateToolArgs`) before the handler. Evidence: `source-verified`. |
| Engine mutation | `recordWildlifeObservation` creates/updates `field.wildlife`; `installWildlifeControl` appends a `WildlifeControlRecord` and posts the ledger; both call `uniquePrefixedId` across all field records. Evidence: `source-verified`. |
| Scheduler / Night caller | No dedicated wildlife system exists. The profile is consumed through `wildlifeFieldFactor` inside `createAgronomySystem` on every tick (field and zone callsites in `agronomy.ts:1700` and `agronomy.ts:2198`), and through observation reads. Expiry/habituation are lazy clock-derived via `controlEfficacy`, not a Night write. Evidence: `source-verified`. |
| Persisted state and invariants | `FieldState.wildlife?: WildlifeFieldState` (`field-state.ts:225`, `:350-370`) stores bounded `controls` and `observations`. `assertCropAnimalCareState` (`invariants-extra.ts:518-647`) enforces control cap 4, observation cap 12, control id validity, day 1..365, observation values finite in 0..1. `assertStateInvariants` runs from `runTick` (`tick.ts`). Evidence: `source-verified`. |
| Observation / alert | `buildObservation` publishes a top-level `wildlife` catalogue at `observe.ts:870` containing every control, every species profile (including `economicThreshold` from `economicThresholdForSpecies` and `flockPhase` from `wildlifeFlockPhase`), caps, crop value and `enablingTool: 'install_wildlife_control'`. Per-field observations appear when `field.wildlife` exists (`observe-alerts.ts:4479`). Evidence: `source-verified`. |
| Ledger / NAV | Not applicable to profile identity. The billed wildlife actions post to the `crop_protection` expense account (`ledger.ts:94`) and `cash`, as recorded in Stages 5 and 8. Evidence: `source-verified`. |

## Trace and arithmetic

- `deer` is unique in `WILDLIFE_PROFILES`; `isWildlifeId('deer')` is true and `isWildlifeId('dragon')` is false (`wildlife.ts:196`).
- Each species' `vulnerableFromDay`/`vulnerableToDay` contains its peak: deer peak 210 inside 0–365. The seasonal triangular band is zero outside day 60–360, even though the vulnerability window is 0–365; this is intentional per `wildlifePressure` (`wildlife.ts:239`).
- `wildlifePressure` clamps the per-species pressure to `[0,1]` via its uniform draw and seasonal band. `wildlifeObservation` clamps values to `[0,1]` and the observation cap is 12 fresh records per field (`wildlife.ts:862`).
- `MAX_WILDLIFE_DAMAGE_SHARE` (0.18) is just under the sum of published per-species bands (0.185) as documented in `lat.md/precision-agronomy.md`.

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass — one profile, one set of constants, three unique registered tools, exported schema. |
| Reachable | Pass — no hidden domain/state prerequisite; phase gates match M/A/E. |
| Executed | Pass by source trace; runtime dispatch not probed. |
| Effective | Pass for profile identity; economics is a separate failure (DEER-01). |
| Observable | Pass for catalogue; see DEER-02 for hidden-truth leak. |
| Settled / durable | Pass structurally (caps validated by invariants). |
| Repeatable / economical | Economic calibration fails in Stage 8; no runtime repeatability claimed. |

## Findings tied to this stage

- **DEER-02** — hidden pressure / exact factor leak in the public surface (High).
- **DEER-06** — missing required-argument alternatives for the three wildlife tools (Low).
