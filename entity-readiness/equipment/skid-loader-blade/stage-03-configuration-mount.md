# Stage 3 — Configuration and mount (`skid_loader_blade`)

**Stage verdict:** Partially functional. The generic switch model and power/capability checks work; no construct job requires this specific attachment (SLBLADE-003) and the yard configure path can skip the capability refusal (SLBLADE-004). Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `configure_machine` binds an attachment to a power unit | `tools/registry/machinery-configure.ts#configureMachineToolEntry:28-679` | source-verified | Executed | Pass |
| 0.5 h switch time, 8 kph switch travel | `engine/machinery.ts#ATTACH_SWITCH_HOURS:634`, `#SWITCH_TRAVEL_KMH:639`, `#checkMachineConfigure:701-794`; `travelSpeedKphFor:663-674` falls back to 8 kph because `working_speed_kph: null` | source-verified | Effective | Pass — `switchHours: 0.5`, `switchKm: 4` |
| Self-propelled with no separate power requirement | `checkMachineConfigure:729-743` skips hp check for `requiredPowerHp: null`; catalog `mount: self_propelled` | source-verified | Effective | Pass |
| Mismatched job refused with actionable path | `checkMachineConfigure:744-755` `IMPLEMENT_INCOMPATIBLE`; activation `machine-capability.ts#machineCapabilityVerdict:502-537` | source-verified | Effective | Pass at activation |
| Yard-only configure without operation | `machinery-configure.ts:83-87` | source-verified | Reachable | Fail — SLBLADE-004 |
| Distinct attachment required by a job | no `requiredAttachmentId` gate in `machine-capability.ts` | source-verified | Effective | Fail — SLBLADE-003 |

## Full trace

- **Public tool / schema:** `configure_machine` (`phase M/A/E`, schema admits `attachmentId`, `machineId`, `operation`, option/weight/field aliases — `input-schema-fallbacks.json#configure_machine`).
- **Availability:** no availability predicate; cash checked for factory options only (`machinery-configure.ts:346-352`).
- **Handler / mutation:** resolves `attachmentEquipmentId` from fleet or catalog, calls `checkMachineConfigure`, stamps `attachmentId` / `configure.attachmentId`, charges `switchHoursPending`/`switchKm` to a bound live order and pays the operator (`machinery-configure.ts:561-624`), or reports `plannedOnly: true`.
- **Scheduler/Night:** switch hours become progress overhead via `MAX_SWITCH_HOURS_PENDING` (`engine/scheduler/work-orders.ts`).
- **State / invariants:** `machine.attachmentId`, `machine.configure`; `assertStateInvariants` validates installed-field seam (`:1114-1135`).
- **Observation / recovery:** `get_machinery_status` reports `attachmentId`, `headerId`, `switchHours`/`switchKm` in tool data; `IMPLEMENT_INCOMPATIBLE` names `configure_machine` at activation.
- **NAV:** factory options raise `fullConditionValueCents` and recompute resale (`machinery-configure.ts:485-536`).

## Finding references

- SLBLADE-003 (Medium), SLBLADE-004 (Medium), SLBLADE-007 (Low).
