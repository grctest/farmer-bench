# 7. Repair and parts.

## Scope

Restore a failed utility through real repair. Verify `repairStructureToolEntries` exposes the tank and water system with matching provider-visible schemas, repair restores condition and clears damage for a real price and delay, parts and labour post to the ledger once, availability is gated, and a second claim in the same tick cannot mint condition.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| `repairStructureToolEntries` exposes `repair_structure` | `src/farmbench/tools/registry/machinery-repair.ts:742` filters the one entry | source-verified | Present and exported; the live registry registers `repairToolEntries`, which includes it |
| Schema admits structure ids | `repairToolEntries` handler reads `structureId`/`structure_id`, `conditionGain`; generated schema includes them (no hand-written schema) | source-verified | Passes |
| Repair works for the opening tank/water system | Handler requires `structure.constructReady === true` + completed `construct_structure` work order + loader | source-verified | **Fails** for both opening utilities until a construct work order is run (FTW-03) |
| Repair restores condition for a real price | `costCents = max(1, round(basis * gainApplied / 100))`; gain capped 25 pts; `applyStructureConditionWrite` | source-verified | Passes when reachable |
| Repair clears storm damage | `stormDamagePct` scaled down; cleared at 100 | source-verified | Passes |
| Parts/labour post to the ledger once | `applyEffects` posts `repairs`/`cash` once; `constructReady` set false prevents a second claim | source-verified | Passes (no parts account; a single cash debit) |
| Delay is modelled | `repair_structure` itself is immediate; time delay lives in the `construct` work order (loader dispatch) not in `repair_structure` | source-verified | **Partial** — no explicit repair downtime for the utility |
| Water system alternate repair | `manage_livestock action=water waterAction=repair` restores `water_system` to 100 at `basis * gain` (min fee), no construct order | source-verified | Passes, but bypasses the published `repair_structure` schema and the 25-pt cap |
| Double-claim guard | `constructReady` cleared after repair; precondition requires it | source-verified | Passes for `repair_structure` |

## End-to-end trace

- **Exposed**: `repair_structure` (machinery, `M/A/E`, order 46.5); `manage_livestock action=water waterAction=repair`; `get_structure_status` names `repair_structure` as enabling tool.
- **Reachable**: the handler's `PRECONDITION_FAILED` path requires the agent to `start_work_order`/`activate_work_order` a loader `construct` on the structure first. The opening utilities have no `constructReady`.
- **Executed**: `repair_structure` validates the bound construct order, caps gain at 25, charges the basis-proportional cost, writes condition and posts `repairs`/`cash` once.
- **Effective**: condition and resale rise from the stable basis; storm damage falls; `constructReady` is cleared so no double claim.
- **Observable**: return data `{ structureId, condition, costCents }`; `get_structure_status` updates the condition/enablingTool.
- **Settled**: one ledger posting. No receivables. Rejected paths return input state.
- **Repeatable**: the once-per-crop-year `constructYearIndex` caps construction; repair itself can be repeated in later phases while `constructReady` remains true only until the first repair (then false).

## Findings

- FTW-03 (High): opening utilities cannot be repaired via the published tool until a construct order exists.
- FTW-09 (Medium): failed-water prerequisite names the wrong enabling tool.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: **partially functional** — the repair handler is priced and once-keyed, but its precondition blocks the two opening utilities.
