# Stage 1 — Identity and profile

**Verdict: Fully functional** (source-verified). `rabbit` is a bounded, published vertebrate profile with bounded observation/control caps; no hidden-state prerequisite.

## Evidence matrix

| Gate | Claim | Exact symbol / source | Class | Verdict |
|---|---|---|---|---|
| Exposed | Exactly one `rabbit` profile | `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES` (lines 32–83), `WILDLIFE_IDS` (89–91) | source-verified | pass |
| Exposed | Peak 60, spread 110, days 0–90, 0.035/animal-day | `WILDLIFE_PROFILES.rabbit` (73–82) | source-verified | pass |
| Exposed | Published caps: 4 controls, 12 observations, 30-day age, 0.18 cap, 100,000¢/ac value | `#MAX_WILDLIFE_CONTROLS_PER_FIELD` (137), `#MAX_WILDLIFE_OBSERVATIONS_PER_FIELD` (140), `#WILDLIFE_OBSERVATION_MAX_AGE_DAYS` (146), `#MAX_WILDLIFE_DAMAGE_SHARE` (152), `#WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` (155) | source-verified | pass |
| Reachable | Host crops include alfalfa/soybean/wheat | `WILDLIFE_PROFILES.rabbit.crops` (76) | source-verified | pass |
| Executed | A control declares `rabbit` as a target | `WILDLIFE_CONTROLS.repellent.targetIds` (113–121) | source-verified | pass |
| Effective | 0.18 ceiling is the reachable cap over per-species bands (sum 0.185) | `MAX_WILDLIFE_DAMAGE_SHARE` comment (148–152), `wildlifeFieldFactor` (528) | source-verified | pass |
| Observable | Caps and profiles published in top-level observation | `src/farmbench/engine/observe.ts` lines 629–656 (controls, species, `maxControlsPerField`, `maxDamageShare`, `cropValueCentsPerAcre`) | source-verified | pass |
| Settled | Crop value is a *provisional* pricing constant, not cash | `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` (155) + ledger postings in `installWildlifeControl` (715–727) | source-verified | pass |

## Complete trace

- **Public tool/action + schema:** none registers the profile itself. `get_wildlife_status` (`field_work`, `*` phase, read-only) publishes the control catalogue, species profiles and caps from `observe.ts`'s `wildlife` block; `get_wildlife_status` schema is generated from `fallbackArgKeysFor` (domain `field_work`).
- **Registration/availability:** `wildlifeToolEntries` is spread exactly once into `TOOL_REGISTRY` (`tools/registry.ts#TOOL_REGISTRY`, line 155); `TOOL_BY_NAME` throws on duplicate names (908–917); the three wildlife entries carry no `placeholder`/`agentSafe:false`, so `providerVisibleTools()` (968–970) admits them; no `available`/`prerequisite` predicate, so `availableToolsForState` (1054–1088) gates them by phase alone.
- **Handler:** `get_wildlife_status` handler (`tools/registry/wildlife.ts#invoke`, lines 190–283) calls `observedWildlifePressureStatus`, `freshWildlifeObservation`, `wildlifeFieldFactor`, `controlEfficacy`, `wildlifeTreatmentDecision`.
- **Engine mutation:** none in this stage (read-only profile identity).
- **Scheduler/Night caller:** `community.ts#wildlifeCropDamageNightSignals` (1334–1360) is the Night consumer of high-pressure signals; profile identity flows through `observedWildlifePressure(field, clock)` (wildlife.ts 551–566).
- **Persisted state + invariants:** `WildlifeFieldState` optional seam (`state/field-state.ts#WildlifeFieldState`, 356–360) with `WildlifeControlRecord` (341–346) and `WildlifeObservationRecord` (349–354); `assertStateInvariants` → `invariants-extra.ts` lines 566–595 bounds control/observation counts and field ids/days/values.
- **Observation/alert:** `observe.ts` lines 629–656 and `observe-alerts.ts` lines 3931–3969; `wildlifeAlerts` (wildlife.ts 829–880).
- **Ledger/NAV settlement:** profile value is only a cost/threshold basis; the real money move is the `crop_protection`/`cash` posting on scout/install (wildlife.ts 715–727; tool lines 94–106). `computeNav` reads cash from the ledger (`scoring.ts#defaultPricers.accountBalance`, 303–310).
- **Exact source symbols:** `WILDLIFE_PROFILES`, `WILDLIFE_IDS`, `WILDLIFE_CONTROLS`, the five cap constants, `WildlifeFieldState`, `assertStateInvariants`.

## Findings

None in this stage. Note: the profile's 0.035/animal-day figure is the per-day damage input; the seasonal-band consequence is assessed in stage 2 and the payback mismatch in stage 3.

## Resolved since prior audit

No prior finding was scoped to profile identity; the historical report's stage-1 "pass" is unchanged, but the current verdict is re-derived from source rather than inherited.
