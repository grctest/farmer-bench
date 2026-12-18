# Stage 1 — Identity and profile (`deer`)

**Verdict: Fully functional** (source-verified).

## Evidence matrix

| Gate | Evidence (exact source symbol) | Class | Verdict |
|---|---|---|---|
| Exposed | `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES.deer` — `{id:'deer', name:'Deer', crops:['corn','soybean','alfalfa','wheat'], peakDay:210, spreadDays:150, vulnerableFromDay:0, vulnerableToDay:365, damagePerAnimalDay:0.045}` | source-verified | pass |
| Reachable | `wildlife.ts#WILDLIFE_IDS = Object.keys(WILDLIFE_PROFILES)` (stable draw order); `wildlife.ts#WILDLIFE_CONTROLS.deer_fence`/`.repellent` target `'deer'` | source-verified | pass |
| Executed | `observe.ts#v6ObservationViews` publishes `wildlife` catalogue (controls, species incl. `peakDay`/`spreadDays`/windows/`damagePerAnimalDay`/`economicThreshold`, caps, enabling tool) into `get_observation` | source-verified | pass |
| Effective | `wildlife.ts#MAX_WILDLIFE_DAMAGE_SHARE = 0.18` (published ceiling just under the 0.185 sum of five species bands at full pressure); `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100_000` | source-verified | pass |
| Observable | `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4`, `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12`, `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30` defined and read by handlers/invariants | source-verified | pass |
| Settled | `WILDLIFE_CONTROLS.deer_fence` cost 5,200¢/ac, efficacy 0.78, persistence 365 d, habituation 0; `repellent` 900¢/ac, 0.38, 30 d, 0.009/day; both charge through `installWildlifeControl` ledger posting | source-verified | pass |

## Complete trace

- **Public tool/action & schema:** no mutation tool creates a profile. Discovery is read-only: `get_observation` (`observe` domain, phase `'*'`) → `Observation.wildlife` (`src/farmbench/engine/observe.ts#Observation.wildlife`, declared at `observe.ts:3007`, built by `observe.ts#v6ObservationViews` at `observe.ts:629-656`). The companion read is `get_wildlife_status` (generated schema `fieldId`/`field_id`; phase `'*'`, readOnly; wrapped by `withDryRunEntries` because `field_work` is a dry-run domain). `wildlifeControlCatalogue()` is the single id/cost/target/efficacy authority (`wildlife.ts:171-189`).
- **Registration & availability predicate:** `src/farmbench/tools/registry.ts:155` spreads `wildlifeToolEntries` exactly once; `TOOL_BY_NAME` (`registry.ts:908-917`) throws on duplicate names; no `placeholder: true` on the three entries, so `providerVisibleTools()` admits them; no `available`/`prerequisite` gate on the entries, and `field_work` is not `LIVESTOCK_ONLY_TOOLS` (`registry.ts:1041-1077`), so the surface is open in any opening state.
- **Handler:** `observe.ts#buildObservation` → `v6ObservationViews#wildlife`; `registry/wildlife.ts#get_wildlife_status` handler.
- **Engine mutation:** none for identity; constants are code-level. Seams are created only by `recordWildlifeObservation` / `installWildlifeControl` (stages 4–5).
- **Scheduler/Night caller:** none needed; `runTick` (`tick.ts#runTick`) carries fields with their `wildlife` seam unchanged through the canonical system order.
- **Persisted state & invariants:** `FieldState.wildlife?: WildlifeFieldState` (`field-state.ts:218-219`); `state/invariants-extra.ts:566-595` bounds controls ≤ 4, observations ≤ 12, day 1..365 and each observation value 0..1; enforced by `tick.ts#runTick` via `assertStateInvariants` on the Night-close/validate cadence (summary tier every tick).
- **Observation/alert:** `observe.ts#v6ObservationViews#wildlife` includes `enablingTool: 'install_wildlife_control'` passed through `validateRegisteredToolReference` (`observe.ts:4610-4618`); alerts from `wildlife.ts#wildlifeAlerts` fan into `observe-views.ts:5041`.
- **Ledger/NAV settlement:** no profile-level posting; control costs post through `installWildlifeControl` (stage 5) and damage reaches NAV through the lot (stage 4).

No defect recorded at this stage.
