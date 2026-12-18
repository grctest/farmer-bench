# Stage 7 — Repair and parts

**Stage verdict: Fully functional.** Both the structure repair (`repair_structure`) and infrastructure-asset repair (`repair_infrastructure_asset`) are registered and reachable. Condition restoration is gradual and storm damage is cleared only at full condition; cash posts once per repair; partial repairs are honest. (The structure path has no per-call once-key — see trace.)

Persona: seed `gb-audit-2026` (analysis lens), standard ruleset, opening state, 365-day horizon. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| `repairStructureToolEntries` exported as the structure-only slice | `tools/registry/machinery-repair.ts:736-744` | source-verified |
| `repair_structure` registered via `machineryToolEntries` (provider-visible) | `tools/registry/machinery.ts:117, 634, 1608`; `registry.ts:189` | source-verified |
| Requires completed construct work order bound to a loader; actionable codes | `machinery-repair.ts#repair_structure:508-561` | source-verified |
| Partial condition gain; clears `stormDamagePct` only at full condition | `machinery-repair.ts:562-618` | source-verified |
| Full repair clears the *linked* asset failure via `clearLinkedStorageFailure` | `machinery-repair.ts:637-640`; `infrastructure-assets.ts#clearLinkedStorageFailure:975-997` | source-verified (dead for opening bin) |
| `repair_infrastructure_asset` clears `failed` for grain_bin/silo assets | `tools/registry/infrastructure.ts:301-...`; `infrastructure-assets.ts#inspectInfrastructureAsset` family | source-verified |
| Resale basis recomputed via `applyStructureConditionWrite` (no NAV mint) | `machinery.ts#applyStructureConditionWrite:540-552` | source-verified |
| Cash posts once via plain `applyEffects`; dispatcher checks invariants post-invoke | `machinery-repair.ts:619-636`; `dispatcher.ts:1620` | source-verified |

## Complete trace

- **Exposed.** `repairStructureToolEntries` filters `repairToolEntries` to exactly `repair_structure` (`machinery-repair.ts:742-744`); it is included through `machineryToolEntries` (`machinery.ts:1608`) and `TOOL_REGISTRY` (`registry.ts:189`) — source-verified. Input schema admits `structureId`/`structure_id`, `conditionGain`, work-order keys (`tools/input-schema-fallbacks.json` `repair_structure` row) — committed-artifact.
- **Reachable.** `repair_structure` requires `constructReady`, a completed `construct` work order matching `lastConstructWorkOrderId`, a delivered/grounded loader with `construct` capability (`machinery-repair.ts:522-560`), returning `PRECONDITION_FAILED` with `start_work_order`/`activate_work_order` otherwise (source-verified). `repair_infrastructure_asset` is reachable from `get_infrastructure_status` (source-verified).
- **Executed.** Bounded gain `min(conditionGain, MAX_GAIN)`; `repairedCondition = min(100, condition+gain)`; cost from full-condition basis × gain (`machinery-repair.ts:562-589`). Storm damage scaled down proportionally and zero at 100% (`:601-618`). Cash posts once via plain `applyEffects` (`machinery-repair.ts:619-636`); there is no per-repair once-key on the structure path, but a repeat at full condition returns `STRUCTURE_AT_FULL_CONDITION` (`:579-585`). Post-invoke invariants run at `dispatcher.ts:1620` — source-verified.
- **Effective.** Condition rises, resale recomputed from stable basis (`machinery.ts:540-552`), storm damage cleared only at full. At full condition, `clearLinkedStorageFailure` also clears the linked asset's `failed` flag (`machinery-repair.ts:637-640`; `infrastructure-assets.ts:975-997`) — source-verified.
- **Observable and recoverable.** `get_structure_status` publishes condition/storm damage and `repair_structure` enabling tool (`infrastructure.ts:475-500`); `get_infrastructure_status` publishes `repair_infrastructure_asset` (`:418-436`). `UNKNOWN_STRUCTURE`, `INSUFFICIENT_CASH`, `STRUCTURE_AT_FULL_CONDITION` codes are specific and non-destructive (source-verified).
- **Settled and durable.** Structure repair posts one `repairs`/`cash` ledger write via `applyEffects` (`machinery-repair.ts:619-636`); the dispatcher runs `assertStateInvariants` on the post-invoke state (`dispatcher.ts:1620`). The machine-repair path additionally calls `assertStateInvariants` locally (`machinery-repair.ts:463`) — source-verified.
- **Repeatable and economical.** Repeated repair of a full-condition structure is refused (`STRUCTURE_AT_FULL_CONDITION`). Economics not probed.

No distinct open finding for this stage. Note the deeper failure-link defect is audited in stages 1/2/6, not here: `clearLinkedStorageFailure` resolves `structure.infrastructureAssetId ?? structure.id` (`infrastructure-assets.ts:980`), so a full `repair_structure` on the opening hopper bin does **not** clear the `grain_bin` asset's `failed` flag either — the same GB-OPEN-BIN-FAIL-LINK root cause. `repair_infrastructure_asset` remains the direct recovery for that asset.

Back to the [index](README.md).
