# Findings and fixes — capacity rebind (re-run)

**Verdict: READY on the central guarantee; 0 High / 3 Medium / 5 Low gaps remain.**

The suspected dead seam — capacity resources frozen from
`DEFAULT_CAPACITY_RESOURCES` at session creation so purchases never rebind dispatch
slots — is **not reproducible** in this checkout. `capacityResourcesForState` is
recomputed from live state on every scheduler tick and every tool invocation; the
default contributes no crew or truck slot. The prior audit's one High finding
(out-of-service truck phantom slot) is **fixed**. Remaining gaps are about what the
agent can *see* and about published helpers with no live consumer.

**Evidence:** source-verified in this checkout; runtime-probed: none (the fixed-seed
`--seed 1` dispatcher probe was skipped per operator constraint). Every finding
below cites a file/symbol pair with its live-caller chain; no finding rests on an
unrun probe.

## Severity summary

| ID | Severity | Finding |
|---|---|---|
| M1 | Medium | `capacityTruthView`/`governingConstraint`/`dispatchSlots` have no live caller; no per-phase dispatch/settle funnel is on the tool/observation wire. |
| M2 | Medium | Capacity readout has no per-asset attribution or undelivered/excluded reasons, so a no-slot purchase is invisible. |
| M3 | Medium | `crew = 1 + employed` counts unavailable hands; `schedulableCrew` can overstate staffable slots. |
| L1 | Low | Caller-pinnable `base.overheadReserveHours` survives live derivation (documented override). |
| L2 | Low | Empty-fleet `base.machines = 1` reads as a phantom machine slot in the readout. |
| L3 | Low | `schedulableCrewSlots` is published/named in docs but has no live dispatch caller. |
| L4 | Low | No committed same-seed ±machine rebind evidence artifact. |
| L5 | Low | `hire_contractor` books a separate pool and is not labelled as not rebinding dispatch slots. |

## Medium

### M1 — Published "binding truth" is dead to the agent; no throughput funnel

- **Evidence:** `capacity.ts#capacityTruthView` (`src/farmbench/engine/scheduler/capacity.ts:1039-1083`)
  computes `dispatchSlots` (`:1031, 1057-1062`) and `governingConstraint`
  (`:1064-1082`) via `governingConstraintForWorkOrder` (`:968-1013`). Grep across
  `src/**/*.{ts,tsx}` and `*.astro` finds **no live caller**: only tests
  (`tests/unit/engine/enh-capacity-arbitration.test.ts:204-208`,
  `enh-governing-constraint.test.ts:224-248`) and the internal
  `capacityWithChoreReserve` use of `.choreReserveHours` (`capacity.ts:801`).
  `get_action_capacity`'s payload (`src/farmbench/tools/registry/scheduler.ts:265-334`)
  has `schedulableMachines`/`schedulableCrew` but no `dispatchSlots`, no
  `governingConstraint`, and no dispatched/settled/skipped counts.
- **Doc conflict:** `lat.md/scheduler.md:55` states "The UI reads the label; it
  never recomputes it" — no such UI caller exists.
- **Live dispatch uses a *different* call site:** `availableSlotsFor(...)` in
  `src/farmbench/engine/scheduler/index.ts:1264-1271` (and `:1346-1350`). The
  formulas agree, but the agent cannot see the result of either.
- **Impact:** the agent cannot compare "slots shown" with "orders dispatched" — the
  exact before/after measurement the persona requires. This is a published helper
  with no caller, which the prompt instructs us to record as a defect.
- **Fix:** wire `capacityTruthView(state, context?.catalog?.equipment, orderReadout)`
  into `get_action_capacity` and publish `dispatchSlots` and the
  `governingConstraint` label; add a per-phase funnel (`slotsAvailable`,
  `slotsBound`, `ordersCompleted`, `ordersSkippedByGate{reason}`) sourced from
  `runScheduler` at `src/farmbench/engine/scheduler/index.ts:2528-2560`. Either
  expose the constraint to the UI or correct `lat.md/scheduler.md:55`.

### M2 — No per-asset attribution or delivery/exclusion reasons

- **Evidence:** observation `capacity` is aggregate
  (`src/farmbench/engine/observe-views.ts:5323-5336`: `machineSlots`, `crewSlots`,
  `serviceableTrucks`); `CapacityTruthView`
  (`capacity.ts:1022-1037`) has no contributions array. `buy_machine` stamps
  `availableDay`/`availableYearIndex`
  (`src/farmbench/tools/registry/machinery.ts:1230-1236`) and
  `machinery.ts#machineDelivered` (`:710-718`) gates the slot; grounded/laid-up
  units are filtered at `capacity.ts:372-380`. None of those reasons reach the
  agent.
- **Live-caller chain:** `machinery.ts#buyMachineToolEntry` →
  `equipment-acquisition.ts#buyMachine` → `state.machinery.machines` →
  `capacity.ts#capacityResourcesForState:372-398` →
  `scheduler/index.ts:2292-2296` / `observe-views.ts:5325`.
- **Impact:** buying a machine with lead time raises no slot on the day of purchase
  and the readout gives no reason or future slot delta; the agent can mistake the
  purchase for a no-op.
- **Fix:** add `contributions[]` (machine id, worker id, condition, delivered day)
  and `excluded[]`/`pendingDelivery[]` with reasons to `CapacityTruthView` and to
  `get_action_capacity`/observation capacity slices.

### M3 — Unavailable hands count toward crew slots

- **Evidence:** `capacity.ts:348-351, 389` sets `crew = 1 + employed` over every
  employed worker without an availability check; availability is enforced later by
  `scheduler/index.ts#operatorQualifiedForOperation` (`:1283-1290, 1300-1308`,
  injured/ill/exhausted at fatigue ≥ 90) and by `labor.ts#workerAvailable`.
- **Live-caller chain:** `dispatcher.ts:1539-1542` → `scheduler.ts:201-205`
  (`get_action_capacity` publishes `schedulableCrew`, `:297`) →
  `scheduler/index.ts:708-716` (`bookingCrewSlots`).
- **Impact:** `get_action_capacity` can advertise a crew slot that dispatch will
  refuse to staff, so a hire appears to raise throughput when it may not.
- **Fix:** publish `unavailableCrew` with reasons next to `schedulableCrew`
  (`src/farmbench/tools/registry/scheduler.ts:297`), or exclude unavailable hands
  from the slot count in `capacityResourcesForState` while keeping their hours
  reserve.

## Low

### L1 — Caller-pinnable overhead reserve survives the state derivation

- **Evidence:** `capacity.ts:386` spreads `base` first and never overwrites
  `overheadReserveHours`; `resolveOverheadReserveHours` (`:824-825`) returns it
  verbatim; `src/farmbench/runner/dispatcher.ts:411, 468` lets a caller pass it at
  `createSession`. The live default `DEFAULT_CAPACITY_RESOURCES` has no such field,
  and `CapacityResources` documents an explicit zero as an intentional "unreserved
  hero schedule" opt-in (`capacity.ts:70-76`).
- **Impact:** not a hidden snapshot, but a caller can freeze part of capacity while
  assets change, weakening the rebind guarantee for non-default callers.
- **Fix:** strip `overheadReserveHours` from the live base path, or remove the
  `capacityResources` parameter from `createSession` and keep it for stateless
  callers only.

### L2 — Empty-fleet machine floor reads as a phantom slot

- **Evidence:** `capacity.ts:391-394` returns `base.machines` (1) when
  `state.machinery.machines.length === 0`, while dispatch finds no capable machine
  from the same empty fleet (`scheduler/index.ts:1272-1274`).
  `lat.md/scheduler.md:174` calls this a disclosed "machine floor".
- **Impact:** a brand-new farm reports one machine slot it cannot use.
- **Fix:** report `machines: 0` for an actually empty fleet and expose the legacy
  floor as a separately labelled field.

### L3 — `schedulableCrewSlots` has no live dispatch caller

- **Evidence:** `capacity.ts#schedulableCrewSlots` (`:766-779`) is re-exported in
  `src/farmbench/public/engine.ts:806` / `engine-operations.ts:142` and named in
  `lat.md/scheduler.md:47`, but only tests call it; dispatch uses
  `crewSlotsAfterReserves` (`capacity.ts:751-759`, `scheduler/index.ts:709-714`).
- **Impact:** an agent reading docs may treat a fatigue-blind advisory helper as
  the dispatch authority.
- **Fix:** wire it into a live readout or explicitly mark it legacy/advisory in the
  docs and public barrel.

### L4 — No isolated rebind evidence artifact

- **Evidence:** `docs/reference/scripted-year-baseline.json` records `nav`/
  `profitCents` only (checked by `scripts/check-reference-year.ts`); no committed
  artifact compares slots before/after a purchase. This re-run did not perform the
  fixed-seed probe, so no observed result is recorded.
- **Fix:** add a paired same-seed ±1-machine/hand scripted scenario with per-phase
  slot and completion counts; commit its artifact beside the reference year.

### L5 — Contractor hire does not rebind dispatch slots, and is not labelled

- **Evidence:** `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`
  (`:199-208`) books against `contractor-capacity.ts#contractorPoolCrewDays` (`:142`)
  / `#bookContractor` (`:363`), a separate physical pool with recorded-only
  haul/bale/truck services (`lat.md/machinery-labor.md#Contractor capacity`). It
  never changes `capacityResourcesForState.crew` (`capacity.ts:348-351, 389`).
- **Impact:** "hire crew" via contractor does not raise dispatch slots; only
  `hire_worker` does. The tool surface does not disclose the distinction.
- **Fix:** add an explicit note to the `hire_contractor` description and label
  contractor crew-days separately from dispatch crew slots in the observation.

## Resolved since prior audit

- **Prior F1 (High) — out-of-service truck still yielded one truck slot:** FIXED.
  Prior report cited `capacity.ts:395-398` returning `base.trucks` when
  `serviceableTrucks === 0`. Current `capacity.ts:398` returns
  `trucks: serviceableTrucks` with no fallback; the doc comment at `:395-397` now
  agrees, and `scheduler/index.ts:798, 1729` uses
  `effectiveResources.trucks ?? 1`, whose fallback is unreachable on the live path.
  A broken owned truck now contributes zero truck slots.
- **Prior F2 (Medium) — caller-pinned overhead reserve:** still present but
  reclassified Low (L1); it is a documented explicit override, and the live
  default path does not set it.
- **Prior F3 (Medium) — aggregate readout, no per-asset attribution:** still
  present, re-verified as M2.
- **Prior F4 (Medium) — unavailable workers count toward crew slots:** still
  present, re-verified as M3.
- **Prior F5 (Low) — no isolated rebind evidence artifact:** still present,
  re-verified as L4.

## Verified working (not findings)

- No session-frozen capacity snapshot: `dispatcher.ts:1539-1542` and
  `scheduler/index.ts:2292-2296, 676-680` re-derive on every call/tick; the boot
  `phaseCapacity` call at `dispatcher.ts:427-430` is discarded validation.
- Machines exclude grounded, laid-up, out-of-service, undelivered and yard-only
  `construct` units (`capacity.ts:372-380`).
- `DEFAULT_CAPACITY_RESOURCES` supplies no crew and no truck slot
  (`capacity.ts:389, 398`).
- Purchase tools persist to the exact arrays capacity reads
  (`machinery.ts:1268-1280` → `state.machinery.machines`;
  `labor.ts:642-645` → `state.labour.workers`) and post real ledger entries.
- Dispatch gates on live slots via `availableSlotsFor`
  (`scheduler/index.ts:1264-1271`) and truck slots via `boundTruckSlots`
  (`:1257-1262`); completed work settles through `recordCompletedWorkOrder`
  (`:2537-2560`).
- Orientation surfaces enabling tools before investment: `crewHint`
  (`labour-management.ts:153-164`, `observe.ts:4379`) and registered `buy_machine`/
  `hire_worker` (`registry.ts:189-190`).
