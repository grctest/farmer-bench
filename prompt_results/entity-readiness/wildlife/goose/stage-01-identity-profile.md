# Stage 1 — Identity and profile

**Verdict: fully functional** (all applicable gates pass at source).

Evidence basis: **source-verified**. Seed `farmbench-audit-goose-1`, standard ruleset, planted corn opening field, 365-day horizon (persona only; no runtime probe).

## Complete trace

| Trace item | Exact source detail | Class |
|---|---|---|
| Public tool/action | No goose-specific action; identity is an engine profile. Public discovery via `get_observation.catalogues.wildlife` and `get_wildlife_status`. | source-verified |
| Profile entry | `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES.goose` (lines 43–52): `id:'goose'`, `name:'Geese'`, `crops:['corn','soybean','wheat']`, `peakDay:120`, `spreadDays:90`, `vulnerableFromDay:0`, `vulnerableToDay:150`, `damagePerAnimalDay:0.03`. | source-verified |
| Published caps | `#MAX_WILDLIFE_DAMAGE_SHARE = 0.18` (152); `#WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100_000` (155); `#MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` (137); `#MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12` (140); `#WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30` (146). | source-verified |
| Registration | `src/farmbench/tools/registry.ts` imports `wildlifeToolEntries` (106) and spreads it (155); `TOOL_REGISTRY` (844–905) asserts unique names (908–917). | source-verified |
| Availability | `providerVisibleTools` (968–970), `availableToolsForState` (1054–1088); wildlife tools carry no `available`/`prerequisite`/`placeholder`. | source-verified |
| Handler / mutation | Profile is read-only; consumed by `wildlifePressure`, `wildlifeFieldFactor`, `economicThresholdForSpecies`, `wildlifeObservation`, `wildlifeAlerts`, `wildlifeControlCatalogue`. | source-verified |
| Observation publication | `src/farmbench/engine/observe.ts#getObservation` `catalogues.wildlife` (629–656) publishes each species id/name/crops/peak/spread/vulnerable days/damage-per-animal-day/economic threshold plus `maxControlsPerField`, `maxDamageShare`, `cropValueCentsPerAcre`, `enablingTool:'install_wildlife_control'`; validated at 4610–4618. | source-verified |
| Ledger / NAV | No profile-level posting; identity is state metadata. | source-verified |

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | One `goose` key in `WILDLIFE_PROFILES`; catalogue published via observation; no duplicate registration | source-verified | pass |
| Reachable | `get_observation` phase `'*'`, no hidden prerequisite | source-verified | pass |
| Executed | Profile read by live pressure/damage/threshold helpers | source-verified | pass |
| Effective | Caps bounded and finite; figures match the prompt's contract (0.18, 100,000, 4/12/30) | source-verified | pass |
| Observable/recoverable | Profile and caps are agent-discoverable in `get_observation` | source-verified | pass |
| Settled/durable | N/A (metadata) | source-verified | pass |
| Repeatable/economical | N/A (metadata) | source-verified | pass |

**Notes.** The 0.18 cap is the sum-of-full-pressure bands (0.045+0.03+0.025+0.05+0.035 = 0.185) rounded down; goose contributes 0.03 of that. The profile is correct and bounded. See WLD-G4 in `findings-and-fixes.md` for the *window* mismatch (peak/spread band vs vulnerable window), which is a behaviour defect, not an identity defect.
