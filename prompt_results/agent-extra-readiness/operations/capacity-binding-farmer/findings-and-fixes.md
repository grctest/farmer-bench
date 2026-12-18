# Findings and fixes — capacity-binding farmer (re-run)

Verdict **READY-WITH-GAPS**. Slot binding is live, observable enough to act on, and seed is not
spent before a slot exists. Three material gaps remain: a bound-then-cancelled plant order strands
seed (High); capacity derivation advertises service-overdue machines that the capability verdict
refuses (High); and the documented per-order capacity truth view is an advisory-only seam with no
live tool/UI caller (Medium). All findings below cite current source symbols with live-caller
chains; no runtime probe was performed (operator constraint).

## Severity summary

| ID | Severity | Finding | Status vs prior audit |
|----|----------|---------|------------------------|
| F1 | High | Cancelling a bound plant order strands consumed seed and ledger expense | Unresolved (prior F1) |
| F2 | High | `capacityResourcesForState` counts service-overdue machines that cannot bind | New |
| F3 | Medium | `capacityTruthView`/`governingConstraint`/`dispatchSlots` and `schedulableCrewSlots` have no live tool/UI caller | New (corroborated by historical sibling audits) |
| F4 | Medium | Observation `capacity` is gross/catalog-blind and can disagree with dispatch | New |
| F5 | Low | `DUE_SERVICE` queue path drops the `schedule_maintenance` enabling tool | New |
| F6 | Low | No binding-specific observable in the 365-day artifact / compact observation | New |
| F7 | Low | Owner crew-slot floor is implicit in activation | Unresolved (prior F3) |

---

## F1 [High] Cancelling a bound plant order strands consumed seed

- **Evidence (file/symbol + live caller chain):**
  - Seed is consumed at binding: `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`
    (`:1661-1682`) → `consumeSeedInventoryForPlantOrder` → `src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder`
    (`:1489-1548`), then ledger/post and `markPlantingSeedSettled` (`:1717-1736`, `:226-241`).
    Path 2: `src/farmbench/engine/scheduler/index.ts#runScheduler` (`:1441-1503`).
  - Cancellation: `src/farmbench/engine/scheduler/work-orders.ts#cancelWorkOrder` (`:865-874`) calls
    only `withReleasedBindings` (`:778-783`); `ALLOWED.active` includes `'cancelled'` (`:566-574`).
    Public caller: `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` →
    `cancel_work_order` handler (`:500-546`, `cancelWorkOrder` at `:533`, only transplant restore at `:534`).
    Night callers: `scheduler/index.ts:2360` and `:2412`; `carry-over.ts:757`.
  - No reversal symbol exists: grep for `seedSettled`/`inputMarketSeedConsumption` shows no refund
    path; `state/invariants-extra.ts:2758-2764` keeps the consumed-work-order id list append-only.
- **Why:** a seeded, bound order can be cancelled before any stand effect lands. The seed lot and
  the `seed`/`cash` (or `seed`/`inventory`) expense stay posted, and the consumed-work-order id
  blocks any later attempt to reuse that charge, so replanting buys seed twice. Exactly the
  suspected dead/advisory seam in the prompt.
- **Exact fix:**
  1. Extend `WorkOrderEffectData` (`work-orders.ts:170-180`) with `seedConsumption?: { lotIds: string[]; valueCents: number; workOrderId: string }`, stamped by both consumers.
  2. Add `refundSeedForCancelledOrder(state, order)` in `engine/input-market.ts`: restore each lot's quantity/value, remove the id from `extendedSystems.inputMarketSeedConsumption.workOrderIds`, and post a reversing entry with `postOnceKeyedLedgerEntry` key `seed:plant:<orderId>`.
  3. Call it from `cancelWorkOrder` callers — the `cancel_work_order` handler (`registry/scheduler.ts:533`), `scheduler/index.ts:2360`/`:2412`, and `carry-over.ts:757` — or add an optional refund callback parameter to `cancelWorkOrder` so engine and tool paths share one authority.
  4. Add a source test: create→bind→cancel→confirm inventory and ledger restored→replant→confirm exactly one net charge.

## F2 [High] `capacityResourcesForState` counts service-overdue machines that cannot bind

- **Evidence (file/symbol + live caller chain):**
  - `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (`:343-408`) filters
    machines at `:372-379` on `condition > 0`, `!outOfService`, `!laidUpForYear`, `machineDelivered`
    — but **not** `machineServiceOverdue`; machines count = `serviceable.length - grounded` (`:391-394`).
  - `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (`:112`) refuses
    the same machine with `DUE_SERVICE` at `:246-256`, `enablingTool: 'schedule_maintenance'`.
  - Live callers: `tools/registry/scheduler.ts#get_action_capacity` (`:201`), `engine/scheduler/index.ts#runScheduler`
    (`:676`) / `#createSchedulerSystem` (`:2292`), `tools/registry-work-order-activation.ts` (`:155`),
    `runner/dispatcher.ts` (`:429`, `:1539`), `engine/observe-views.ts` (`:5325`).
- **Why:** the advertised machine slot is real neither for activation nor dispatch. The agent books
  an order against a slot that `machineCapabilityVerdict` refuses, so the order stalls; the
  capacity readout overstates what can bind. `lat.md/scheduler.md#Capacity` promises the
  "delivered, serviceable fleet" — service-overdue is not serviceable under the verdict.
- **Exact fix:** add `!machineServiceOverdue(machine)` to the `:372-379` filter and re-export the
  predicate from `machine-capability.ts` so reporting and dispatch share one definition. Add a
  regression assertion that `get_action_capacity.machines` drops by one when a fleet machine goes
  service-overdue on seed `1`.

## F3 [Medium] Documented per-order capacity truth is an advisory-only seam with no live caller

- **Evidence (file/symbol + live caller):**
  - `src/farmbench/engine/scheduler/capacity.ts#capacityTruthView` (`:1039-1083`) publishes
    `crewHours`, `choreReserveHours`, `slots`, `dispatchSlots` (`:1031`, `:1057-1062`) and optional
    `governingConstraint`; `governingConstraintForWorkOrder` (`:968-1013`) supplies the label.
  - Repo-wide grep: the only callers are `capacity.ts:801` (internal, for `choreReserveHours`) and
    unit tests (`tests/unit/engine/enh-capacity-arbitration.test.ts`, `enh-governing-constraint.test.ts`).
    **No tool, observation, dispatcher or UI caller.** `schedulableCrewSlots` (`capacity.ts:766-779`)
    is likewise exported only through `public/engine.ts:806` / `public/engine-operations.ts:142` and
    `api-manifest.json:960`, with no internal caller; live code uses `crewSlotsAfterReserves` (`:751-759`).
  - `src/farmbench/tools/registry/scheduler.ts#get_action_capacity` (`:265-334`) publishes
    `schedulableMachines`/`schedulableCrew` but neither `dispatchSlots` nor `governingConstraint`.
  - Doc claim: `lat.md/scheduler.md#Capacity` — "The UI reads the label; it never recomputes it";
    `lat.md/scheduler.md#Capacity` names `availableCrewHours` and `schedulableCrewSlots` as the
    slot converters.
- **Why:** a published helper with no live caller is a defect. The agent cannot see the one
  constraint (implement/tractor/crop-scope/fuel-buffer/crew/machine) that actually paced or held
  its order, so "every field order binds a real slot" is not observable at the per-order level.
- **Exact fix:** in `get_action_capacity`, accept an optional `workOrderId`, build
  `orderReadout = { order, verdict: machineCapabilityVerdict(state, order, ...) }`, and return
  `dispatchSlots` and `governingConstraint` from `capacityTruthView(state, context?.catalog?.equipment, orderReadout)`.
  Either delete `schedulableCrewSlots` or delegate it to `crewSlotsAfterReserves` so the documented
  helper has a single live authority. Update `lat.md/scheduler.md#Capacity` to match.

## F4 [Medium] Observation capacity is gross and catalog-blind

- **Evidence (file/symbol + live caller chain):**
  - `src/farmbench/engine/observe-views.ts` (`:5325`) calls `capacityResourcesForState(state)` with
    no catalog and publishes `machineSlots: capacityResources.machines`, `crewSlots: capacityResources.crew`
    (`:5326-5336`); `src/farmbench/engine/observe.ts#buildObservation` embeds it as `capacity` (`:4375`,
    type `:2715-2722`).
  - `get_action_capacity` (`registry/scheduler.ts:201-205`, `:213`, `:220-225`) passes the catalog and
    subtracts bound machines/reserves.
  - `capacity.ts#isYardOnlyMachine` (`:313-325`) is applied only when `catalog !== undefined` (`:374`).
- **Why:** `Observation.capacity.machineSlots` can count a yard-only `construct` implement and shows
  totals rather than free slots, so a text-only agent acting on the compact view can misjudge
  whether a slot exists. The two public surfaces disagree on the same tick.
- **Exact fix:** pass `context?.catalog?.equipment` into the observation derivation, add
  `dispatchSlots` (F3) and net `freeMachines`/`freeCrew`, and rename the raw fields
  `totalMachines`/`totalCrew` so no consumer mistakes them for availability.

## F5 [Low] `DUE_SERVICE` queue path drops the recovery hint

- **Evidence:** `registry-work-orders.ts#activateCropWorkOrderCore` (`:2729-2783`) treats only
  `IMPLEMENT_INCOMPATIBLE`, `NO_CAPABLE_EQUIPMENT`, `CROP_SCOPE_MISMATCH` as outright refusals;
  `DUE_SERVICE` falls into the generic queue branch (`:2769-2783`) with `queuedReason` but no
  `enablingTool`. The verdict itself carries `enablingTool: 'schedule_maintenance'`
  (`machine-capability.ts:253`).
- **Why:** an agent sees a queued order with no named recovery action, stalling until auto-cancel.
- **Exact fix:** add `DUE_SERVICE` (and `MACHINE_NOT_DELIVERED`) to the refusal branch at `:2734-2739`,
  forwarding `activated.data.enablingTool` or `configure_machine` fallback; alternatively include
  `enablingTool: activated.data.enablingTool` in the queued result at `:2775-2780`.

## F6 [Low] No binding-specific observable in the 365-day artifact / compact observation

- **Evidence:** `docs/reference/scripted-year-baseline.json` (**committed-artifact**) pins seed `1`
  `finalHash`, NAV and profit but no `bound`/`settled`/`queued`/`seedStranded` counts;
  `observe.ts#WorkOrderObservation` (`:1949-1972`) omits `effectData`/`seedSettled`;
  `registry/observe.ts#get_work_orders` (`:447-470`) does return raw orders, so the data exists but
  is not surfaced in the compact view.
- **Why:** the operator cannot verify from season evidence that binding held, only that a year
  settled; the prompt's "observable evidence that binding holds" is only partly met.
- **Exact fix:** add `seedSettlement` to `WorkOrderObservation` and a bounded per-day binding
  summary (`ordersBound`, `ordersQueuedByReason`, `ordersSettled`, `seedStrandedOnCancel`) to
  the observation and the scripted-year artifact. Then run a fixed-seed `--seed 1` dispatcher probe
  (not done here) to confirm.

## F7 [Low] Owner crew-slot floor is implicit in activation

- **Evidence:** `registry-work-order-activation.ts:1006` uses
  `Math.max(effectiveResources.crew, 1 + employedCount)`; `get_action_capacity` publishes `crew`
  from `capacityResourcesForState` (`registry/scheduler.ts:288`) with no floor field. Prior audit F3.
- **Why:** an agent reading the capacity object cannot see that activation will always grant the
  owner a slot, so a "0 crew" readout and an activatable order can coexist.
- **Exact fix:** publish `ownerSlotFloor: 1` (or `crewFloor`) in `get_action_capacity`, or encode it
  in `capacityResourcesForState` and document it in `lat.md/scheduler.md#Crew capacity caveat`.

---

## Resolved since prior audit

The prior report in this folder (`findings-and-fixes.md`, read as a historical lead) listed three
findings. Current-source re-check:

- **Prior F1 (High, cancel strands seed): NOT resolved.** Re-verified as F1 above: `cancelWorkOrder`
  still has no seed/ledger reversal.
- **Prior F2 (Low, "preview capacity and binding capacity can disagree"): resolved as a
  non-defect for agentic readiness.** `runner/dispatcher.ts#createSession` calls `phaseCapacity(...)`
  at `:427-430` and discards the result; no preview is published to the agent, so there is no
  agent-visible disagreement. The session `capacityResources` is passed to tools as a default base
  but cannot open slots (crew/trucks are state-derived), matching "caller attestations never open
  capacity" (`lat.md/scheduler.md#Capacity`). The inert call remains harmless; optional cleanup is
  to delete it or attach it to a published preview.
- **Prior F3 (Low, owner slot floor implicit): NOT resolved.** Re-verified as F7 above.

Prior "Verified working" claims were re-checked and still hold: `capacityResourcesForState` has
live production callers; `phaseCapacity` is enforced in activation/dispatch; seed is consumed only
for bound orders; `consumeSeedInventoryForPlantOrder` is once-only per work-order id.

## Evidence constraints

- No tests, CI checks or dispatcher runs were executed, per operator instruction.
- Runtime behavior was not re-probed; all findings use current file/symbol evidence with live-caller
  chains, plus one committed artifact for the 365-day season.
- `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` docs were not used as evidence.
