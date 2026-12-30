# Stage 11 — Failure modes and recovery

**Verdict for this stage: fully functional (source-verified).** Every prompt
failure mode maps to a specific, non-destructive rejection with a named next
tool; rejected construct work does not pay out condition or hours.

## Requirement

Enumerate breakdown, empty tank, grounded site, mismatched attachment,
cold-start refusal, missing parts, a structure still failing after a partial
job, storm damage above the 40% cap and lien-blocked sale; each rejection code
specific, non-destructive and actionable; rejected construction rolls back
without restoring condition, consuming hours or cash, and cannot crash the
harness.

## Evidence matrix

| Failure | Code | Next tool | Evidence class | Source symbol |
|---|---|---|---|---|
| Breakdown | `outOfService` + `paused_operator` ("machine breakdown") | `repair_machine` / `schedule_maintenance` | source-verified | `machinery-system.ts` breakdown branch; `machineCapabilityVerdict` (`MACHINE_OUT_OF_SERVICE`) |
| Empty tank | `FUEL_EMPTY` (activation) / dry pause (`machine refuel — tank dry`) | `refuel` | source-verified | `machineCapabilityVerdict`; `machinery-system.ts` dry branch |
| Grounded site | `MACHINE_OUT_OF_SERVICE` (`grounded_until_serviced`) / `FROZEN_GROUND` pause / `field not trafficable` weather pause | `repair_machine`, `get_field_status` | source-verified | `machineCapabilityVerdict`; `machinery-system.ts`; `scheduler/index.ts` pause |
| Mismatched attachment | `WRONG_ATTACHMENT`, `LOADER_OVERLOAD`, `IMPLEMENT_INCOMPATIBLE` | `configure_machine` / `buy_machine` | source-verified | `checkMachineConfigure`; `constructAttachmentGate`; `machineCapabilityVerdict` |
| Cold-start refusal | `COLD_START_REFUSED` | `refuel` (winter grade) | source-verified | `machineCapabilityVerdict` |
| Missing parts | `PARTS_UNAVAILABLE` for yard; dealer pays parts lead-time | `buy_machine` for spare parts / wait | source-verified | `repair_machine` yard branch; `#repairPartsDelayDays` |
| Partial structure | `PRECONDITION_FAILED` (no completed construct); failed flag persists until condition >20 | `start_work_order` → `activate_work_order` → `repair_structure` | source-verified | `repair_structure`; `applyStructureConstruction`; `structureProvidesService` |
| Storm >40% cap | clamped at 40 | n/a (bounded) | source-verified | `infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT` |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | `pay_off_lien` / `release_lien` | source-verified | `sell_machine`, auction handlers via `lienSaleGuard` |
| Leased sale/auction | `LEASED_MACHINE` | `terminate_lease` | source-verified | `sell_machine`; auction handlers |
| Rejected construct | no state mutation: activation returns pre-invoke state | schedule/configure again | source-verified | `activate_work_order`; effect applied only in completion (`applyFieldOperationCompletion`) |
| Horizon | `LEAD_TIME_EXCEEDS_HORIZON`; `LEAD_TIME_EXCEEDS_HORIZON` for lease | `buy_machine` earlier | source-verified | `buy_machine`, `lease_machine` |

## Non-destructiveness check (source-verified)

- `activate_work_order` and `configure_machine` perform all gates before any
  state write; the failing branch returns `{ state, code, data }` with the
  original state (its own `state` parameter). No condition, hours, cash or
  ledger mutation occurs on a refusal.
- Construct condition is applied only in `applyFieldOperationCompletion`, i.e.
  after the order reaches `complete`; a paused or rejected order never reaches
  that branch.
- `repair_machine` checks the `ALREADY_SETTLED` once-key before any write, and
  the repair handler calls `assertStateInvariants` on the state it builds, so a
  duplicate post cannot double charge.
- The only mutation on a failed breakdown is the machine's own
  `outOfService`/`readyTick` and the order pause, which is the intended
  consequence and is reversible by repair.

## Edge notes

- `sell_machine` on an in-use machine returns `MACHINE_IN_USE` with
  `enablingTool: cancel_work_order`; a herd-bound machine names `manage_dairy`.
- A rejected `configure_machine` with `misuseOverride` does not fall back to a
  partial write; the override path returns a priced `misuseHoursUpliftPct` and
  still writes nothing on refusal.

