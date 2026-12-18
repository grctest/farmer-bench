# Stage 1 — Identity and profile (`vole`)

Verdict: **fully functional** (source-verified). The vertebrate is a bounded,
published profile; all required constants exist with the specified values.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Result |
| --- | --- | --- | --- |
| `vole` profile is published | `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES.vole` (lines 63–72): `id:'vole'`, `name:'Voles'`, `crops:['alfalfa','corn','soybean']`, `peakDay:30`, `spreadDays:120`, `vulnerableFromDay:0`, `vulnerableToDay:365`, `damagePerAnimalDay:0.05` | source-verified | Pass |
| Exactly one registry entry per wildlife id | `WILDLIFE_IDS = Object.keys(WILDLIFE_PROFILES)` (`wildlife.ts#WILDLIFE_IDS`, lines 89–91); keys are object-literal-unique | source-verified | Pass |
| Damage cap = 0.18 | `wildlife.ts#MAX_WILDLIFE_DAMAGE_SHARE = 0.18` (line 152); comment records `0.045+0.03+0.025+0.05+0.035 = 0.185` sum of bands | source-verified | Pass |
| Crop-value proxy = 100,000 cents/acre | `wildlife.ts#WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100_000` (line 155) | source-verified | Pass |
| Control cap = 4 per field | `wildlife.ts#MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` (line 137) | source-verified | Pass |
| Observation cap = 12 per field | `wildlife.ts#MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12` (line 140) | source-verified | Pass |
| Observation max age = 30 days | `wildlife.ts#WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30` (line 146) | source-verified | Pass |
| Caps are enforced in code, not just declared | install: `wildlife.ts#installWildlifeControl` lines 675–683; observation: `#recordWildlifeObservation` lines 788–795; freshness: `#freshWildlifeObservation` line 543; invariants: `src/farmbench/engine/state/invariants-extra.ts` lines 566–595 via `assertCropAnimalCareState` called by `invariants.ts#assertStateInvariants` line 141 | source-verified | Pass |
| Profile discoverable by a text-only agent | `observe.ts` (lines 629–655) publishes species profiles, `damagePerAnimalDay`, `peakDay`, `spreadDays`, windows, per-species `economicThreshold`, caps and `enablingTool:'install_wildlife_control'`; validated in `observe.ts` lines 4610–4618 | source-verified | Pass |
| Profile identity guards exist | `wildlife.ts#isWildlifeId` (158–160), `#isWildlifeControlId` (162–165) | source-verified | Pass |

## Complete trace

- **Public tool/action and exact schema:** no action-specific caller field is required
  for identity. `get_wildlife_status` (phase `'*'`, `readOnly:true`) reads profile-derived
  data; `install_wildlife_control` uses `schemaWithExtraArgs('install_wildlife_control',
  'field_work', { advisoryOnly:{type:'boolean'} })` in
  `src/farmbench/tools/registry/wildlife.ts` (lines 140–146).
- **Registration and availability predicate:** three entries in
  `wildlifeToolEntries` (orders 91.1 `scout_wildlife`, 91.2 `install_wildlife_control`,
  91.3 `get_wildlife_status`); spread once into `TOOL_REGISTRY` via
  `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (import line 106, spread line 155).
  `TOOL_BY_NAME` throws on duplicates, so no shadow registration. No `available`/
  `prerequisite` gate on these entries: reachability is by field existence, phase
  (`M/A/E` for the two mutations, `'*'` for the read) and cash.
- **Handler:** `registry/wildlife.ts#wildlifeToolEntries[].invoke`.
- **Engine mutation:** none for identity; constants are read-only authorities.
- **Scheduler/Night caller:** none required for identity; the daily consumer is
  `createAgronomySystem` → `fieldPestQuality` (see stage 4).
- **Persisted state and invariants:** `FieldState.wildlife?: WildlifeFieldState`
  (`state/field-state.ts` line 219), shaped as `controls[]` + `observations[]`
  (`WildlifeFieldState`, lines 356–360). Caps validated by
  `invariants-extra.ts#assertCropAnimalCareState` (called from `assertStateInvariants`).
- **Observation/alert:** `observe.ts` top-level `wildlife` catalogue block
  (lines 629–655, 714, 4610–4618).
- **Ledger/NAV settlement:** none at identity stage (see stages 5 and 8).
- **Exact source symbols:** `WILDLIFE_PROFILES`, `WILDLIFE_IDS`, `WILDLIFE_CONTROLS`,
  `MAX_WILDLIFE_DAMAGE_SHARE`, `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE`,
  `MAX_WILDLIFE_CONTROLS_PER_FIELD`, `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD`,
  `WILDLIFE_OBSERVATION_MAX_AGE_DAYS`, `isWildlifeId`, `isWildlifeControlId`,
  `wildlifeControlCatalogue`.
- **Evidence class:** **source-verified**.
