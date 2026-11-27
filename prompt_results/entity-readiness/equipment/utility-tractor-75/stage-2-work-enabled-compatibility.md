# Stage 2 — Work enabled and compatibility (power, mount, crop scope, headers/options)

**Stage verdict:** Partially functional. The tractor carries `transport_machine`, `checkMachineConfigure` enforces the power ceiling when an attachment is explicitly named, and `configure_machine` stamps the chosen implement. But the power/capability ceiling is **not** enforced by work-order activation or scheduler auto-dispatch when no explicit attachment is passed, and the 0.5 h / 1 h switch time is reported but not consumed. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Tractor advertises `transport_machine` only | `catalog/data/equipment.json` tractor entry; `catalog/equipment.ts#EQUIPMENT_OPERATIONS:8-29` | `source-verified` | Exposed | Pass |
| Power ceiling gate exists | `engine/machinery.ts#checkMachineConfigure:463-524` (`powerHp < requiredPowerHp` → `IMPLEMENT_INCOMPATIBLE` at `:488-496`; capability check `:498-509`) | `source-verified` | Effective | Pass **when** `nextAttachmentId` supplied |
| Attach/header switch constants | `engine/machinery.ts:431-436` (`ATTACH_SWITCH_HOURS 0.5`, `HEADER_SWITCH_HOURS 1`, `SWITCH_TRAVEL_KMH 8`) | `source-verified` | Effective | Constant correct; charging gap below |
| `configure_machine` records implement from catalog, not caller label | `tools/registry/machinery-configure.ts:59-88,140-160,315-334` | `source-verified` | Effective | Pass — stamps `attachmentId`/`headerId` on machine |
| Switch hours persisted? | `tools/registry/machinery-configure.ts:361-391` (adds `switchKm` to `totalDistanceKm`/`remainingDistanceKm` only); `:416` returns `switchHours` as data | `source-verified` | Effective | **Fail** — `switchHours` never booked as consumed time (`UT75-004`) |
| Over-tier implement refused at work-order binding? | `tools/registry-work-order-activation.ts#resolveMachineBinding:852-869`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:68-220` | `source-verified` | Reachable / Effective | **Fail** — power check needs explicit `attachmentId`; verdict uses fleet-wide capability union (`:108-118`) and per-machine capability only for spray/harvest (`:122-140`) (`UT75-001`) |
| Compatible implement driven to persisted crop/haul outcome | `engine/scheduler/index.ts#runScheduler` work-order completion; `tools/registry/machinery.ts#hire_contractor:1236-1315` (harvest/till via `applyCropWorkOrderCompletion`/`applyFieldOperationCompletion`) | `source-verified` | Executed | Partial — real field effects exist but are reachable through contractor synthetic orders; tractor power gate absent |

## Full end-to-end trace

- **Public tool / exact schema:** `configure_machine` (`action: configure`, `phase M/A/E`; schema admits `machineId`, `attachmentId`/`attachment_id`, `headerId`/`header_id`, `cropId`/`crop_id`, `operation`, `options`/`optionIds`, `implementWeightKg`, `ballastKg`, `tyrePressureKpa`, `seedPlateId` — `tools/input-schema-fallbacks.json#configure_machine`). `activate_work_order` (`tools/registry-work-order-activation.ts:85-148`, schema admits `machineId`/`machine_id`, `operatorId`/`operator`) and `create_*_work_order` tools.
- **Registration / availability:** `configureMachineToolEntry` spread once via `tools/registry/machinery.ts:679`; activation entries in `tools/registry.ts` work-order groups; no `placeholder`/`available` predicate on the configure entry.
- **Handler:** `configure_machine` at `machinery-configure.ts:28-425`; `activate_work_order` at `registry-work-order-activation.ts:85-...`.
- **Engine mutation:** machine `attachmentId`/`headerId`/`configure` stamp (`:315-336`); option price ledger debit (`:339-359`); order `totalDistanceKm`/`remainingDistanceKm` delta (`:379-389`); work-order `reserved`/`active` transition at activation.
- **Scheduler / Night caller:** `engine/scheduler/index.ts:681-710` `capableMachineIds` → `machineCapabilityVerdict`; `:943-1130` resume/rebind uses same verdict; `configure` switch distance feeds `remainingDistanceKm`, which scheduler consumes as travel.
- **Persisted state + invariants:** `machine.attachmentId`, `machine.headerId`, `machine.configure.*`, `order.remainingDistanceKm`; invariants check bound machine uniqueness (`engine/state/invariants.ts:842`) and `effectData.kind` coupling. `MACHINE_PHYSICS_BOUNDS` clamps weight/tyre pressure (`machinery-configure.ts:249-313`).
- **Observation / alert:** `get_machinery_status` exposes `attachmentId`/`headerId` (`tools/registry/machinery.ts:289-290`); activation returns `IMPLEMENT_INCOMPATIBLE` with reason.
- **Ledger / NAV settlement:** factory options debit `equipment`/credit `cash` once (`machinery-configure.ts:340-358`); no NAV credit for the implement attachment itself.
- **Callers / rollback / duplicates / units:** rejection branches return original `state`; catalog lookup fails closed for unknown implement/header (`:76-86,93-102`); switch km uses `Math.round(...*100)/100` (2 dp); single registration.

## Finding references

- `UT75-001` — fleet-wide capability union + conditional power gate admits an over-tier/wrong-capability binding of the 75-hp tractor (High).
- `UT75-004` — attach/header switch hours are not charged to the bound work order (Medium).
- `UT75-009` — contractor fallback applies wear/fuel to an arbitrary owned machine (Medium; stage 9).
