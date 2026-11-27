# Stage 2 — Work enabled and compatibility

Scope: bale work-order binding of the baler, a >=75 hp tractor, an operator and cut forage/straw. Seed/ruleset/horizon: fixed seed not executed; `standard`; 365 days. Runtime dispatcher probes **not authorized**; no runtime success claimed.

## Verdict

- Overall stage verdict: **Partially functional** (source-verified).
- Technical support: `checkMachineConfigure` enforces the 75 hp floor and emits `IMPLEMENT_INCOMPATIBLE`, but only when the caller supplies `attachmentId`; the shared dispatch gate checks catalog fleet capability rather than the bound implement, so a baler is not required to bale.
- Economic result: attach/switch time (0.5 h) is charged through order travel distance; profitability not verifiable.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| `checkMachineConfigure` enforces `required_power_hp` with specific `IMPLEMENT_INCOMPATIBLE` reason | source-verified | `src/farmbench/engine/machinery.ts:463-524` (power check `:483-497`) | pass, but conditional on `nextAttachmentId !== undefined` |
| `machineryToolEntries` exposes both bale attachments | committed-artifact intent vs source | prompt §3.2 vs `tools/registry/machinery.ts:180-1508` | **fail**: `configure_machine` attaches by id; no bale-specific entries (BALER-001) |
| Attach/switch time 0.5 h charged | source-verified | `ATTACH_SWITCH_HOURS` `machinery.ts:431`; `switchKm` `:514-521`; persisted into `totalDistanceKm` at `tools/registry-work-order-activation.ts:625-654` | pass |
| No shadow registration for either operation | source-verified | `TOOL_REGISTRY` uniqueness at `tools/registry.ts:432-441`; `EQUIPMENT_OPERATIONS` distinct at `catalog/equipment.ts:22,25` | pass |
| Baler cannot work unattached / without windrow | committed-artifact intent vs source | prompt §3.2; `machineCapabilityVerdict` `engine/scheduler/machine-capability.ts:68-119` checks `fleetCaps`, not the bound unit; `checkMachineConfigure` power branch gated on caller arg | **fail** (BALER-001) |
| Trafficability / field-state gate on bale orders | source-verified | creation-time `workWindowGate` applies only to `spray`/`harvest` (`tools/registry-work-orders.ts:214-235`), but `runScheduler` pauses any order on an untrafficable field (`engine/scheduler/index.ts:549-566`) | pass at execution (see stage 3) |

## Full trace

- **Public tool/action + exact schema** — `start_work_order` (`scheduler` domain, action `start`, phase `M/A/E`) `tools/registry/scheduler.ts:272-285` accepts `operation` string, so `bale_straw` and `bale_forage` both pass `WORK_ORDER_OPERATIONS` (`engine/scheduler/work-orders.ts:29,38`); `manage_forage action=schedule` `tools/registry-work-order-forage.ts:33-67` restricts operations to `mow_forage|rake_forage|bale_forage` (`:26`). Fallback schema keys for `start_work_order`/`activate_work_order` in `tools/input-schema-fallbacks.json` include `operation`, `machineId`, `operatorId`, `attachmentId`, `implementWidthM`, `speedKmh` [source-verified].
- **Registration / availability predicate** — `start_work_order`/`activate_work_order` registered at `tools/registry/scheduler.ts:270-355`; `manage_forage` at `tools/registry-work-order-forage.ts:29-30` (order 24.85); no `available` predicate requiring a forage stand — availability is enforced in the handler, not registration [source-verified].
- **Handler** — `createOperationWorkOrder` `tools/registry-work-orders.ts:184-420` validates field, operation, residue (`NO_RESIDUE` for `bale_straw`, `:282-297`), acres and plan; `manage_forage` adds `forage_field` effectData (`:58-66`); `activateOperationWorkOrder` `tools/registry-work-order-activation.ts:60-697` checks machine service/grounding/delivery/attachment, operator, capability verdict and capacity [source-verified].
- **Engine mutation** — activation stamps `configuredAttachmentId`, machine `attachmentId`, and charges `switchKm` into order distance (`activation.ts:625-681`); condition <40 refuses binding (`MACHINE_OUT_OF_SERVICE`, `:118-128`); `maybeActivateCropWorkOrder` queues any failed activation for `requireRunnable` callers (`registry-work-orders.ts:1517-1522`) [source-verified].
- **Scheduler / Night caller** — `machineCapabilityVerdict` is the single gate used by both activation (`:561-570`) and scheduler auto-dispatch; its capability membership test uses the whole catalog (`machine-capability.ts:108-118`) and only checks the *bound* implement for `spray`/`harvest` (`:119-140`) [source-verified].
- **Persisted state + invariants** — `WorkOrderState.machineId/operatorId` bound at `activation.ts:615-620`; order uniqueness and machine/operator binding checks at `state/invariants.ts:462,795` [source-verified].
- **Observation / alert** — `buildObservation` surfaces proposed orders as `work_order` alerts naming `activate_work_order` (`lat.md/tools.md:21-24`; `observe.ts` work-order views); `get_action_capacity` (`scheduler.ts:170`) reports slots [source-verified].
- **Ledger / NAV settlement** — no purchase at creation; switch distance raises future fuel/wear charges through `postWorkOrderCosts` (`scheduler/index.ts:1212-1247`) [source-verified].
- **Exact source symbols** — `checkMachineConfigure`, `ATTACH_SWITCH_HOURS`, `GROUNDED_CONDITION` (`machinery.ts:431,463-524,332`); `resolveMachineBinding` (`tools/registry-work-order-activation.ts:753-884`); `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts:68-220`); `createOperationWorkOrder` (`tools/registry-work-orders.ts:184-420`).
- **Evidence class** — [source-verified] throughout; [committed-artifact] for the stated design intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | start/activate/configure tools each registered once [source-verified] |
| Reachable | Partially | owner + machine gates exist; no baler-capability requirement on bound machine (BALER-001) |
| Executed | Partially | orders bind and switch time charges; incompatible order can run without baler |
| Effective | Partially | bale completion requires `forage_field` effectData; generic path is a no-op (BALER-012) |
| Observable + recoverable | Pass | `NO_RESIDUE`, `IMPLEMENT_INCOMPATIBLE`, `MACHINE_OUT_OF_SERVICE`, `MACHINE_NOT_DELIVERED` are specific [source-verified] |
| Settled + durable | Pass | switch distance persisted on order; no cash posts at creation [source-verified] |
| Repeatable + economical | Not verifiable | no fixed-seed season run [source-verified] |

## Findings raised here

BALER-001 (Critical), BALER-012 (Medium), BALER-004 (High, capacity). See `findings-and-fixes.md`.
