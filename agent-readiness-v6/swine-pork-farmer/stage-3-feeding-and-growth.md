# Stage 3 — Feeding and growth

Stage verdict: Partially functional — ration completeness, inventory draw, bunk/transition/heat effects, and growth curves are live, but the published FCR helper `feedForGainKg` has no live consumer.

## Scope

`manage_livestock feed`/`water`/`reserves`/`growth_curve`; four-component swine ration, inventory draw, bunk/transition/heat effects, and one-season processor weight. `mix_tmr` is not a swine requirement.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`; `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` (`growth_curve`, `reserves`) | source-verified |
| Provider schema / fallback / aliases | `components`/`rationId`/`quantityKg`/`bunkCmPerHead` aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `manageLivestock` feed calls `evaluateRation` and a handler table; reserves/growth_curve handled in depth table | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`, `#evaluateRation`, `#rationSwitchPenalty`, `#heatIntakeFactor`, `#assessBunkSpace`; `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES`, `#weightAtAgeKg`; `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg` (published-only) | source-verified |
| Scheduler / Night caller | cohort/detail ticks call `weightAtAgeKg` (`src/farmbench/engine/livestock-cohorts.ts`, `src/farmbench/engine/livestock-detail-tick.ts`) | source-verified |
| Persisted state / invariants | ration components drawn from inventory; `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified |
| Observation | `get_herd_status`, `growth_curve` read | source-verified |
| Ledger / NAV / scoring | feed cost posts cash; herd value from surviving head/condition | source-verified |

## Positive path

Swine ration requires `cattle-grain`, `soy-meal`, `fodder-roots`, `mineral-mix` (`SPECIES_RATIONS`); `evaluateRation` reports missing components and an output multiplier; `weightAtAgeKg` derives processor weight (140 kg target at ~120 days within the 365-day horizon).

## Negative / guard path

Incomplete ration reduces output; ration switch penalty and heat intake factor apply; `reserves` and `growth_curve` reads are state-derived. `feedForGainKg` is re-exported by `src/farmbench/engine/livestock.ts` but never called by a handler or tick, so its FCR figure does not drive live feed draw or gain.

## Source citations

- `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`, `#evaluateRation`, `#rationSwitchPenalty`, `#heatIntakeFactor`, `#assessBunkSpace`
- `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES`, `#weightAtAgeKg`
- `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg`

## Findings

- **F13-01 (Low)** — `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg` is published through `src/farmbench/engine/livestock.ts` with no live growth/settlement caller; the advertised FCR helper is advisory-only. See findings-and-fixes.md.
