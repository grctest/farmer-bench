# Stage 1 — Identity and profile

## Scope

Verify the rabbit vertebrate identity: `WILDLIFE_PROFILES` loads `rabbit` with peak day
60, spread 110, active days 0–90, 0.035 damage/animal-day; the aggregate damage cap
0.18; the crop-value basis 100,000 cents/acre; and the observation bounds
(4 controls/field, 12 observations/field, 30-day max age).

## Evidence

| Claim | Source symbol | Evidence class |
|---|---|---|
| Rabbit profile exists with the published numbers | `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES` (rabbit at line 73) | source-verified |
| Aggregate cap 0.18 | `src/farmbench/engine/wildlife.ts#MAX_WILDLIFE_DAMAGE_SHARE` (line 189) | source-verified |
| Crop value 100,000¢/ac | `src/farmbench/engine/wildlife.ts#WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` (line 192) | source-verified |
| 4 controls/field | `src/farmbench/engine/wildlife.ts#MAX_WILDLIFE_CONTROLS_PER_FIELD` (line 174) | source-verified |
| 12 observations/field | `src/farmbench/engine/wildlife.ts#MAX_WILDLIFE_OBSERVATIONS_PER_FIELD` (line 177) | source-verified |
| 30-day max age | `src/farmbench/engine/wildlife.ts#WILDLIFE_OBSERVATION_MAX_AGE_DAYS` (line 183) | source-verified |
| Host crop list includes six real catalog crops | `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES`; `src/farmbench/catalog/data/crops/*.json` | source-verified |
| Rabbit is the fifth stable id | `src/farmbench/engine/wildlife.ts#WILDLIFE_IDS` (line 121) | source-verified |

Profile as written:

```
rabbit: { id:'rabbit', name:'Rabbits',
  crops:['alfalfa','soybean','winter_wheat','pumpkin','potato','sugar_beet'],
  peakDay:60, spreadDays:110, vulnerableFromDay:0, vulnerableToDay:90,
  damagePerAnimalDay:0.035 }
```

## Exposure trace

| Field | Value |
|---|---|
| Public tools | `scout_wildlife` (91.1), `install_wildlife_control` (91.2), `get_wildlife_status` (91.3) |
| Registration | `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries`, spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts` (import line 107, spread line 156) |
| Domain | `field_work` |
| Phase | `M/A/E` for scouting and install; `*` for the read-only status |
| Prerequisite | none (`availableToolsForState` adds no domain gate) |
| Intervention point | `availableToolsForState` (registry.ts) + `isToolAvailableInPhase` (registry-types.ts) |
| Duplicate/shadow | none: exactly one registry entry per name |
| Provider schema | generated fallback from `fallbackArgKeysFor` (`input-schema-fallbacks.json#tools`): `scout_wildlife` admits `fieldId/field_id`, `noiseMultiplier/noise_multiplier`; `install_wildlife_control` admits `fieldId/field_id`, `controlId/control_id`, `advisoryOnly/advisory_only`; `get_wildlife_status` admits `fieldId/field_id`, `zone_id` |
| Handler | `wildlifeToolEntries` in `src/farmbench/tools/registry/wildlife.ts` |
| Engine mutations | `recordWildlifeObservation`, `installWildlifeControl` (`src/farmbench/engine/wildlife.ts`) |
| Persisted state | `FieldState.wildlife?: WildlifeFieldState` (`{controls, observations, strictDamageGate?}`) |
| Observation/alert | `observe.ts` top-level `wildlife` catalogue (lines 870–898); `observe-alerts.ts` per-field `wildlifeObservation` (lines 4541–4686); `wildlifeAlerts` via `observe-views.ts` line 7611 |
| Ledger/NAV | control/scout cost debited to `crop_protection`, credited to `cash`; no NAV asset |
| Invariants | `src/farmbench/engine/state/invariants-extra.ts` lines 618–647 (caps, valid ids, day 1..365, pressure 0..1) |

## Gate result

- **Exposed** — Pass. One entry each, correct phase/domain, provider-visible, readable
  schema admits handler actions and aliases. One Low drift: `enforcePayback` is declared
  for `install_wildlife_control` but the handler does not read it (RAB-05).
- **Reachable** — Pass. No prerequisite or opening-state gate; status is phase `*`.
- **Executed** — Pass (source). Dispatcher validates and calls the real handlers; both
  write state synchronously.
- **Effective** — Pass for identity (see stage 4 for the damage path).
- **Observable / Settled** — See stages 6 and 8.

## Findings

- RAB-05 (Low): declared `enforcePayback` alias is ignored.
- RAB-06 (Low, cross-cutting): `spreadDays: 110` means the raw band reaches day 170,
  79 days past `vulnerableToDay: 90` (pressure is clipped by the window gate, so this
  is a descriptor/drift issue, not a live overrun).
