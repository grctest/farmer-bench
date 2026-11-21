# Stage 1 — Orientation

Does the agent see which pest guild a release would suppress, and the pressure per field?

## Intended behavior

`lat.md/precision-agronomy.md#Beneficial insects` describes paid, bounded releases that suppress **named pest guilds** for a limited window; `lat.md/precision-agronomy.md#Pest pressure` says pest models combine degree days, leaf wetness, and treatment decisions and feed `lat.md/crops.md#Yield and harvest`. `lat.md/tools.md#Observations` promises compact views that ground the agent before it acts, and `lat.md/tool-catalog.md#Observation and memory` lists the field reads. The intended agent experience is: see field-level pest pressure and the relevant pest profile, know which beneficial targets it, then release before the window lapses.

## What works now

- `scout_field` is registered in `field_work` (`src/farmbench/tools/registry/field-work.ts:439`) and is reachable from the dispatcher. With a standing crop it returns noisy `weeds` / `insects` / `disease` pressure, `pestQuality`, `expectedLossPct`, and an `epidemiology` block from `pestProfileForCrop` / `pestEpidemiologyAdvice` (`src/farmbench/tools/registry/field-work.ts:1356`, `src/farmbench/tools/registry/field-work.ts:1382`) carrying `profileId` (for example `corn_rootworm`, `soybean_aphid`, `gray_leaf_spot`), `kind`, `actionThreshold`, `economicThreshold`, and a `treatment` verdict. Seed-1 probe confirmed fields start bare and `scout_field` correctly returns `NO_CROP` until a stand exists.
- `get_field_status` (`src/farmbench/tools/registry/observability.ts:91`) exposes crop, `blightPressure`, `cropQuality`, and field history; it is available in every phase.
- `profit-opportunities` publishes a `Release beneficial insects` opportunity naming `release_beneficials` with prerequisite `cash and a field` (`src/farmbench/engine/profit-opportunities.ts:95`), so the action is discoverable from the observation slice.

## What is broken or missing now

- **No guild-to-beneficial mapping is published.** `PEST_PROFILES` (`src/farmbench/engine/pests.ts:94`) and `BENEFICIAL_PROFILES` (`src/farmbench/engine/beneficials.ts:15`) are code-level tables; no tool exposes either, and there is no `get_beneficial_profiles` equivalent. The scout's `profileId` and each profile's `targetPestIds` share the same ids, but an agent limited to the public surface cannot learn that `parasitic_wasp` targets `corn_rootworm` without reading source. (BIF-02)
- **Active releases and expiry are invisible.** Neither `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation` — no beneficial/pest/guild/release fields) nor `get_field_status` (`src/farmbench/tools/registry/observability.ts:158`) reports `field.beneficials`, `untilDay`, or a remaining-window readout. The only hint is the one-off `suppression` number in the `release_beneficials` result (`src/farmbench/tools/registry/field-work.ts:1225`); once the turn passes, the agent cannot tell whether a release is still active or has lapsed. (BIF-02)
- **Per-guild pressure is only approximated by `kind`.** `pestProfileForCrop` sorts candidate profiles by the pressure of their `kind` (`src/farmbench/tools/registry/field-work.ts:1369`) rather than by a seeded pressure for that named pest; the underlying pressure comes from `pestPressureComponents` (`src/farmbench/engine/agronomy.ts:204`), which produces only weeds/insects/disease scalars. The named guild in the advisory is therefore a representative label, not an observed guild-specific pressure.

## Exact fixes

1. Add a read-only `get_beneficial_profiles` tool that projects `BENEFICIAL_PROFILES` (`id`, `name`, `targetPestIds`, `efficacy`, `costCentsPerAcre`, `persistenceDays`) and the overlapping `PEST_PROFILES` ids; register it in `src/farmbench/tools/registry/field-work.ts` beside `release_beneficials` and add it to the observed opportunity prerequisites in `src/farmbench/engine/profit-opportunities.ts`.
2. Extend `get_field_status` rows in `src/farmbench/tools/registry/observability.ts:158` with `beneficials: field.beneficials?.map(...)` including `untilDay` and a `daysRemaining` derived from `state.clock`, and add a matching compact `beneficials` view to `buildObservation` in `src/farmbench/engine/observe.ts` so expiry is visible before it lapses.
3. When adding profile data, give `pestPressureComponents` a per-`PestProfile` variant (seeded by the `pests` stream) so `pestProfileForCrop` ranks by actual named-guild pressure; keep the legacy kind-based path for standard-run hash identity if required.
