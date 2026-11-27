# Stage 7 — Repair and parts

**Verdict: Partially functional.** `repair_structure` is reachable, posts cash once and only clears `stormDamagePct` at full condition. It has no owner-hour/contractor binding, accepts a caller-chosen `conditionGain`, and does not clear a failed `grain_bin`/`silo` infrastructure asset; `repair_infrastructure_asset` is a separate full-reset path with a caller-set repair cost.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `repair_structure` (domain `machinery`, phase `M/A/E`) exported via `repairToolEntries` and registered once (`tools/registry/machinery.ts:635`, `tools/registry.ts:169`); `repair_infrastructure_asset` (`tools/registry/infrastructure.ts:157-202`). |
| Reachable | Pass | `structureId` resolved from `state.structures`; cash checked. |
| Executed | Pass | Condition/resale updated; `applyEffects` posts ledger pair. |
| Effective | Partial | Condition restored and storm damage cleared only at 100; linked infrastructure failure not cleared (GB-10). |
| Observable + recoverable | Pass | `get_structure_status`/`get_infrastructure_status` and specific codes `UNKNOWN_STRUCTURE`, `STRUCTURE_AT_FULL_CONDITION`, `INSUFFICIENT_CASH`, `NO_BLOWOUT`. |
| Settled + durable | Pass | One `repairs`/`cash` posting and updated structure persisted. |
| Repeatable + economical | Partial | Second claim in same tick refused at full condition; gain caller-controlled. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| `repair_structure` exposed with correct schema | source-verified | `tools/registry/machinery-repair.ts#repairToolEntries` :297-395; `tools/input-schema-fallbacks.json:tools.repair_structure` (`structureId`, `structure_id`, `conditionGain`) | Confirmed |
| Repair restores condition and clears `stormDamagePct` only at full | source-verified | `machinery-repair.ts:328-369` (`stormDamagePct: 0` only when `repairedCondition >= 100`) | Confirmed |
| Partial repairs represented honestly | source-verified | `machinery-repair.ts:356-365` retains prior storm damage below 100 | Confirmed |
| Cash posted once | source-verified | `machinery-repair.ts:370-387` via `engine/effects.ts#applyEffects`; resale = `max(old, fullResale*condition/100)` (`:353-360`) | Confirmed |
| Owner hours or contractor bound | source-verified | `machinery-repair.ts:306-393` (no labour path; contrast `repair_machine` yard path `:200-216`) | **Not implemented** (GB-10) |
| Second same-tick claim cannot mint condition | source-verified | `machinery-repair.ts:332-339` returns `STRUCTURE_AT_FULL_CONDITION` | Confirmed |
| Failed infrastructure asset cleared by structure repair | source-verified | `machinery-repair.ts:353-369`; `infrastructure-assets.ts#repairInfrastructureAsset` :236-286 (separate tool) | **Not linked** (GB-10) |

## Full trace

- **Public tool/action + exact schema.** `repair_structure` `structureId`/`structure_id`, `conditionGain` (number, default 20; any positive value accepted); `repair_infrastructure_asset` `assetId`. Both have generated closed schema keys in `tools/input-schema-fallbacks.json`; `repair_structure` domain `machinery` therefore accepts `dry_run` (`tools/registry.ts:198-209`, `:235`).
- **Registration/availability predicate.** `repairToolEntries` (`tools/registry/machinery-repair.ts:29`) is spread into `machineryToolEntries` (`tools/registry/machinery.ts:635`) and registered once (`tools/registry.ts:169`, duplicate names throw at `:432-441`); `availableToolsForState` (`:498`).
- **Handler.** `repair_structure` (`tools/registry/machinery-repair.ts:300-394`); `repair_infrastructure_asset` (`tools/registry/infrastructure.ts:166-201`).
- **Engine mutation.** `structures[index] = {...structure, condition: min(100, condition+gain), resaleValueCents: max(old, basis*newCondition/100), fullResaleValueCents, stormDamagePct: 0 only at full}` (`machinery-repair.ts:353-369`); cost `max(1, round(resale*gain/100))`; cash guard at `:344-346`. `repairInfrastructureAsset` sets `conditionPct: 100`, `failed: false`, new inspection stamp and ledger (`infrastructure-assets.ts:245-285`).
- **Scheduler/Night caller.** No work-order path for structure repair; `repair_machine` sets `outOfService`/`readyTick` (`machinery-repair.ts:217-233`) but `repair_structure` does not. Night wear reapplies `-0.5` every 30 days (`engine/finance/household-night.ts:13-29`).
- **Persisted state + invariants.** `StructureState.condition`/`resaleValueCents`/`stormDamagePct`/`fullResaleValueCents` (`engine/state/storage-state.ts:9-24`, `storage-logistics.ts:21-27`); `InfrastructureAssetState.failed` (`infrastructure-assets.ts:59-72`). `assertStateInvariants` (`engine/state/invariants.ts:89`) checks structure resale safe-integer (`:906-908`) and infrastructure via `assertInfrastructureState` (`:146`).
- **Observation/alert.** `get_structure_status` exposes `stormDamagePct`, `floodProtected`, `cause`, `enablingTool: 'repair_structure'` (`tools/registry/infrastructure.ts:228-247`); storm notice names `repair_structure` (`engine/infrastructure-assets.ts:422`).
- **Ledger/NAV settlement.** `applyEffects` posts `repairs` debit / `cash` credit once (`machinery-repair.ts:370-387`); NAV re-prices the structure via `structureWriteDownCents` (`engine/scoring.ts:268-281`).

## Findings

- **GB-10 (Medium)** — `repair_structure` has no labour binding, unbounded caller `conditionGain`, and no link to the failed-infrastructure flag; `repair_infrastructure_asset` restores 100 unconditionally with caller-supplied cost.

Prompt-naming note: the prompt calls this entry set `repairStructureToolEntries`; the current export is `repairToolEntries` (`tools/registry/machinery-repair.ts:29`). The tool name `repair_structure` itself is correct.
