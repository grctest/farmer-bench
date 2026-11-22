# Stage 4 — Shelter mitigation

Shelter mitigation is genuinely wired and settles state: standing shelter cuts the tick's thermal health penalty and mortality before they reach condition and head count, and the shelter tool charges cash and persists `herd.shelterKind`. The gap is reachability and discovery, not physics — the action is hidden from the tool description, its schema key is missing from the generated fallback, and there is no separate cooling/shade tool, so an agent reading the public surface has no clear way to deploy the mitigation the engine already rewards.

## What works

- `shelterThermalRelief` (`src/farmbench/engine/livestock-ration.ts:830-871`) returns heat/cold factors: `barn` 0.5/0.1, `shelter` 0.6/0.35, `windbreak` 0.8/0.6, `open`/unknown 1/1 (no relief). `mitigateThermalLoad` (`:743-771`) applies the heat leg when tMax ≥ 32 °C and scales mortality by `min(heatFactor, coldFactor)`.
- The live tick calls both: `thermalReserveForHerd` (`src/farmbench/engine/livestock-tick.ts:142-190`) builds bands at `:156`, mitigates at `:162-167`, and emits a `THERMAL_SHELTERED` notice at Night when relief was applied (`:171-179`). The mitigated values feed `mortalityRate` (`:805`), `stressLoad` (`:822-827`) and `adjustedHealthPct` (`:905-917`), so shade changes real herd state. [[lat.md/livestock-systems#Housing and grazing]]
- The shelter action is a real paid mutation: `shelterFollowup` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:783-850`) validates `open|windbreak|shelter|barn`, charges `$0/$80/$220/$600` to `repairs`, posts a balanced ledger entry, and writes `herd.shelterKind`; it is dispatched as `shelter` in `FOLLOWUP_ACTION_HANDLERS` (`:1061`) via `manageLivestock` (`registry-livestock.ts:69,167`).
- Cold-wet relief uses the same seam: `assessColdWetNewborn` (`livestock-ration.ts:930-985`) reads `herd.shelterKind` inside `herdDiscipline` (`livestock-husbandry.ts:295-322`), so one shelter purchase covers both legs.

## What is broken or missing for an AI agent

- **Undiscoverable action.** The `manage_livestock` description enumerates inspect/feed/water/collect/treat/sell/movement/report_disease/standstill/depopulate/minerals/colostrum/breed/reserves/growth_curve but **not** `shelter` (`src/farmbench/tools/livestock/livestock.ts:17`). A model that follows the advertised action list will never install shade.
- **Schema key missing.** `shelterKind` is not in `V3_HANDLER_ARG_KEYS` or `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:16-102,115-237`); the per-tool fallback for `manage_livestock` has no heat/shelter key. The handler accepts the generic `kind` alias (`registry-livestock-followups.ts:792`), and `kind` *is* a shared key (`input-schema-fallbacks.ts:75`), so the action is technically callable as `{action:'shelter', kind:'barn'}` — but an agent sending the natural `shelterKind:'barn'` will fail schema validation. [[lat.md/tool-domains#Schema fallbacks]]
- **No cooling/shade tool exists.** A scan of all 339 generated tool entries finds none named for cooling, shade or shelter; `shadePct` appears in the global `all` key set but is not attached to any tool. "Cooling" in this build is entirely the four-state `shelterKind` ladder.
- **No enabling tool on the relief notice.** `THERMAL_SHELTERED` (`livestock-tick.ts:175`) confirms relief after the fact but never tells an unsheltered herd how to get it; the heat cut notice (stage 3) is a free string with no `requires`.
- **The relief is invisible to daily observation.** `shelterKind` is absent from `HerdObservation` (`observe.ts:193-210`); only `manage_livestock inspect` exposes it (stage 1).

## How to fix

- Add `shelter` (and its `shelterKind` argument) to the `manage_livestock` tool description at `tools/livestock/livestock.ts:17`, and add `shelterKind`/`shelter_kind` to `V3_HANDLER_ARG_KEYS` in `input-schema-fallbacks.ts:16-102` so the natural argument validates.
- Expose a dedicated `set_shelter` / `manage_cooling` action (or a thin tool) with a documented `{herdId, shelterKind}` schema and an `enablingTool` in heat alerts, instead of burying it in a follow-up action table.
- Add `shelterKind` to `HerdObservation` and echo the applied `heatFactor`/`coldFactor` or `relieved` flag, so the agent can verify that cooling changed the settlement (F-02).
- Add a seeded test that `shelterKind:'barn'` lowers a hot day's `thermalHealthPenalty` and preserves more `avgWeightKg` than `open`, and that the fee posts once per change.

## Evidence

Source-verified: `livestock-ration.ts:743-771,830-871,930-985`; `livestock-tick.ts:142-190,805,822-827,905-917`; `tools/livestock/registry-livestock-followups.ts:783-850,1061`; `tools/livestock/registry-livestock.ts:69,167`; `tools/livestock/livestock.ts:17`; `tools/input-schema-fallbacks.ts:16-102,115-237`; generated fallback table (no cooling/shade/shelter tool name). No live provider used; runtime probe blocked by EIO. See folder README.
