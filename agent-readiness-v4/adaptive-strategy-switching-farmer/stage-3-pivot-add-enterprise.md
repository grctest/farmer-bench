# Stage 3 — Pivot A: add an enterprise

**Current state: works.** Registering a new seam mid-run mutates real state and does not diverge the tick system set.

`manage_bees action=establish`, `manage_poultry action=register` (with `herdId`), `buy_livestock` and register-type tools are ungated and reachable; `buy_livestock` now allocates a monotonic id via `createId('herd', nextSequenceNumber('herd', state.livestock))` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1160`), closing v3 S5. `activeDomains` grows as seams appear, while `src/farmbench/engine/systems.ts#createStandardSystems` and `src/farmbench/runner/dispatcher.ts#createSession` freeze one system set from one options object, so `src/farmbench/engine/tick.ts#runTick` never diverges. `assertDomainCapabilities` is composed into create/restore (`src/farmbench/engine/facade.ts`), and the plan-amendment invariant crash (v3 N3) is fixed, so a pre-pivot plan no longer poisons the next tick.

**Residual (S8, partial):** `manage_poultry action=register` requires `herdId` and `plant_field` requires `seed_units`, but both keys are now published (`herdId` in `COMMON_TOOL_ARG_KEYS` at `src/farmbench/tools/input-schema-fallbacks.ts:274`; `seed_units` in `CORE_TOOL_ARGUMENTS` at `src/farmbench/providers/prompt.ts:118`). The remaining trap is `equipmentId` for `buy_machine`. Source-verified, runtime not re-probed.
