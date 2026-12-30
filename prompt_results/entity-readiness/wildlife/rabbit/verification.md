# Verification

Static re-verification on 2026-12-30 against the current `src/` and `lat.md/` tree.
No dispatcher probe, no `bun test`, and no model provider run was executed.

## Probe context (recorded, not executed)

| Field | Value |
|---|---|
| Seed | `rabbit-audit-2026` |
| Ruleset | standard (`strictDamageGate` false, `policy` undefined) |
| Opening scenario | default `buildStartingState` (one starting lease, day 1 = March 1) |
| Horizon | 365 days / 1,460 phase ticks |
| Runtime probe | **not performed** (no operator authorization) |

## Symbol anchors checked

| Anchor | File | Symbol | Exported | Callers/occurrences |
|---|---|---|---|---|
| `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES` | yes | yes | yes | profiles, pressure, observation, factor |
| `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS` | yes | yes | yes | registry, observation catalogue, decisions |
| `src/farmbench/engine/wildlife.ts#MAX_WILDLIFE_DAMAGE_SHARE` | yes | yes | yes | factor cap, decisions |
| `src/farmbench/engine/wildlife.ts#WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` | yes | yes | yes | thresholds, decisions |
| `src/farmbench/engine/wildlife.ts#MAX_WILDLIFE_CONTROLS_PER_FIELD` | yes | yes | yes | install guard, invariants |
| `src/farmbench/engine/wildlife.ts#MAX_WILDLIFE_OBSERVATIONS_PER_FIELD` | yes | yes | yes | record guard, invariants |
| `src/farmbench/engine/wildlife.ts#WILDLIFE_OBSERVATION_MAX_AGE_DAYS` | yes | yes | yes | freshness, pruning |
| `src/farmbench/engine/wildlife.ts#wildlifePressure` | yes | yes | yes | factor, observation, status |
| `src/farmbench/engine/wildlife.ts#wildlifeObservation` | yes | yes | yes | `scout_wildlife` |
| `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` | yes | yes | yes | `agronomy.ts` x2, status, observation |
| `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies` | yes | yes | yes | decisions, factor, observation |
| `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` | yes | yes | yes | install, status |
| `src/farmbench/engine/wildlife.ts#installWildlifeControl` | yes | yes | yes | `install_wildlife_control` |
| `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` | yes | yes | yes | `scout_wildlife` |
| `src/farmbench/engine/wildlife.ts#wildlifeAlerts` | yes | yes | yes | `observe-views.ts` |
| `src/farmbench/engine/pests.ts#economicThresholdPressure` | yes | yes | yes | `economicThresholdForSpecies` |
| `src/farmbench/engine/agronomy.ts#fieldPestQuality` | yes | yes | yes | whole-field and zoned agronomy ticks |
| `src/farmbench/engine/state/field-state.ts#WildlifeFieldState` | yes | yes | yes | field state seam |
| `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` | yes | yes | yes | `TOOL_REGISTRY` |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | canonical 16-system tick |

## Files inspected

- `src/farmbench/engine/wildlife.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/pests.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/community.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/state/field-state.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/crop-zones.ts`
- `src/farmbench/engine/phenology.ts`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/tools/registry/wildlife.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry-types.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts` (and JSON table)
- `src/farmbench/tools/tool-codes.ts`
- `src/farmbench/core/rng.ts`

## Documentation inspected

All non-test Markdown files directly under `lat.md/` (focus: `precision-agronomy.md`,
`crops.md`, `weather.md`, `enterprise-economics.md`, `finance-night.md`,
`tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`,
`state-seams.md`, `scoring.md`, `scheduler.md`) plus root `README.md` and `CHANGELOG.md`.

## Committed artifacts consulted (dated, not proof of current runtime)

- `docs/reference/tools/field-work-17.json` (`scout_wildlife`)
- `docs/reference/tools/field-work-18.json` (`install_wildlife_control`)
- `docs/reference/tools/field-work-19.json` (`get_wildlife_status`)

These confirm the three tool names were exported at the artifact date; they show schema
drift relative to current source (for example the artifact omits camelCase `fieldId` on
`get_wildlife_status` while current source's fallback table adds it).

## Not verified

- Fixed-seed dispatcher execution of the full scout → threshold → install → tick →
  harvest loop (no operator authorization).
- Realized yield/lot loss from rabbit in a live 365-day run.
- Economics of rabbit control on a real host crop and seed.
