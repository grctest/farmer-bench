# Stage 11 — Failure modes and recovery

**Verdict: Partially functional**
Seed `barn-shed-audit-2026` (recorded, not executed) · ruleset `realism_v1` · horizon 365 days · evidence class: **source-verified** unless noted.

## Claim → symbol → evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Storm-torn barn has a specific notice and enabling tool | `applyStructureWeatherDamage` `STRUCTURE_STORM_DAMAGE` notice naming `repair_structure` (`infrastructure-assets.ts` 1428–1440) | source-verified | pass |
| Flooded shed has a specific code and mitigation | `NO_FLOOD`/`protect_flood_assets`, `INCIDENT_FLOOD_OPENED` (`events.ts` 1139), `applyFloodAssetExposure` | source-verified | pass |
| 20-head capacity loss has a specific non-destructive code | `HOUSING_FULL` with `failedBarns`, `capacityHead`, `enablingTool` (`housing.ts` 484–498) | source-verified | pass |
| Overstock attempt refused non-destructively | `checkHousingCapacity` → `HOUSING_FULL` with unchanged state (`housing.ts` 668–685) | source-verified | pass |
| Double repair claim cannot mint condition | condition capped at 100 and cost proportional (`machinery-repair.ts` 574–618) | source-verified | pass |
| Sale of already-disposed structure refused | `UNKNOWN_STRUCTURE` (`structures.ts` 211–217) | source-verified | pass |
| Recovery paths: protect, repair, restock within capacity, re-list | `protect_flood_assets`, `repair_structure`, `move_herd`, `build_structure` | source-verified | pass |
| `assertStateInvariants` prevents failed barn housing full capacity | `assertHousingInvariants` checks only nominal `capacityHead` (`housing.ts` 787–795); no failed-barn recheck | source-verified | fail → BS-BARN-CAPACITY-MOVE-ONLY |
| Rejected operation leaves cash/condition/inventory unchanged | Handlers return `{ state, code, data }` with the original state on every guard; dispatcher commits only accepted state | source-verified | pass |

## Complete end-to-end trace

- **Public tool / action and schema.** Failure/recovery actions: `protect_flood_assets`, `repair_structure`, `move_herd`, `build_structure`, `sell_structure`, `draw_machine_from_layup`, `respond_to_incident`. All have published schemas and enabling-tool hints.
- **Registration and availability predicate.** Registered via `infrastructureToolEntries`, `machineryToolEntries`, `housingToolEntries`, `structuresToolEntries`; no hidden gating beyond the handler guard predicates.
- **Handler.** Each guard returns the original `state` with a specific code (`UNKNOWN_STRUCTURE`, `PRECONDITION_FAILED`, `HOUSING_FULL`, `SHED_FAILED`, `SHED_FULL`, `NO_COVERED_STORAGE`, `SALE_REQUIRES_LIEN_RELEASE`, `INSUFFICIENT_CASH`, `STRUCTURE_AT_FULL_CONDITION`); no partial mutation occurs before a guard.
- **Engine mutation.** Accepted repairs/protection/sales/ lay-up mutate through the engine helpers; rejected calls are non-destructive. Idempotency derives from persisted stamps (`layUpYearIndex`, structure removal, condition cap).
- **Scheduler / Night caller.** Storm/flood failures fire from the `events` system; recovery actions are agent-invoked; Night passes consume protection and may re-open incidents.
- **Persisted state and invariants.** `assertStateInvariants` (invariants.ts 127–240) checks ids, conditions, ledger balance, storage assignments, structure references; `assertInfrastructureState` checks the inventory; but no invariant re-derives effective barn capacity from structure condition and no double-sale once-key beyond id removal.
- **Observation / alert.** Notices and `get_structure_status` publish the failed state and next tool; rejection `data` carries `reason`/`enablingTool(s)`.
- **Ledger / NAV settlement.** Rejections post no journal entry; accepted recovery posts exactly one entry each.
- **Evidence class.** **source-verified**.

## Notes

Every documented failure mode has a distinct, non-destructive rejection code and a published recovery tool. The invariant gap is specific: a barn that fails while a herd is already inside is not evicted, and `assertHousingInvariants` only compares occupancy to the nominal `capacityHead`, so the 20-head loss cannot be enforced by the invariant layer. Double-sale is prevented by id removal rather than a once-key, which is sufficient because a second call sees `UNKNOWN_STRUCTURE`.
