# Findings and fixes: capacity binding

Ranked by severity. All findings are source-verified; runtime is **not re-probed** (no
dispatcher probe authorized).

## F04-1 (Low, source-verified) Session boot computes `phaseCapacity` and discards the result

- File/symbol: `src/farmbench/runner/dispatcher.ts#createSession`
  (`dispatcher.ts:395-398`).
- Why: `phaseCapacity(sessionRun.state.clock, capacityResourcesForState(...))` is called for its
  return value but the value is not assigned or returned. Only its throw-on-invalid side effect
  is used. That hides whether the boot capacity is meaningful and looks like a dropped
  invariant.
- Exact fix: either assign it (`const bootCapacity = phaseCapacity(...)`) and attach it to the
  session/telemetry, or delete the call and validate resources explicitly
  (`if (...) throw ...`). Prefer the former so the boot snapshot matches dispatch.
- Positive regression: a test asserts the boot capacity equals `get_action_capacity` at the
  opening state.
- Negative regression: invalid capacity resources still throw a `RangeError` at boot.
- Re-verified: `dispatcher.ts:395-398` still calls `phaseCapacity(...)` without assigning the
  result; `phaseCapacity` still throws `RangeError` for invalid crew/machines/trucks
  (`capacity.ts:436-445`) (source-verified).

## F04-2 (Low, source-verified) Two queue paths return different success codes

- File/symbol: `src/farmbench/tools/registry-work-orders.ts:2597-2611` (returns
  `code: 'QUEUED'`) vs `src/farmbench/tools/registry-work-order-activation.ts:1060-1080`
  (returns `code: 'OK'` with `queuedReason: 'phase_capacity'`).
- Why: the same outcome (order queued for capacity) is reported as a non-OK `QUEUED` in one path
  and an `OK` in the other. `isBoundWorkOrder` still sees status `queued` and refuses seed in
  both, so settlement is safe, but an agent branching on `ok` may treat the `OK` path as
  "activated".
- Exact fix: make both paths return `code: 'QUEUED'` (or both `OK` with an explicit
  `workOrderStatus: 'queued'`), and document the choice in `lat.md/scheduler.md#Capacity`.
- Positive regression: exhausting capacity through either path yields the same code and
  `queuedReason`, and no seed is consumed.
- Negative regression: a successfully bound order still returns `OK` with status `active`.
- Re-verified: `registry-work-order-activation.ts:1071-1079` still returns `code: 'OK'` with
  `queuedReason: 'phase_capacity'`, while the pure-capacity fallback in
  `registry-work-orders.ts:2603-2611` returns `code: 'QUEUED'` with
  `queuedReason: activated.code` (source-verified).
- Fix assessment: valid as written. `toolStatusForCode('QUEUED')` is `queued`, so
  `dispatcher.ts:1590-1591` keeps the envelope `ok: true` if the activation path switches to
  `QUEUED`; every in-tree consumer already accepts both codes
  (`registry-work-order-zones.ts:398,462,482`, `registry-work-order-harvest.ts:609,662,947`,
  `registry-work-order-lime.ts:193,394`, `registry-work-order-planting.ts:1607,2108`,
  `registry-work-orders.ts:151,332,1679,2136,2142,2557`).

## F04-3 (Low, source-verified) Seed settlement across two paths relies on one boolean

- File/symbol: `seedSettled` in `src/farmbench/tools/registry-work-order-planting.ts:181` and
  `src/farmbench/engine/scheduler/index.ts:1330,1384` (field declared at
  `src/farmbench/engine/scheduler/work-orders.ts:177`).
- Why: two independent writers settle seed (tool on bind, scheduler on promotion). Exactly-once
  depends on both remembering to read and set `seedSettled`. A future writer that consumes seed
  without stamping it would double-charge; there is no assertion that seed ledger postings match
  orders marked settled.
- Exact fix: route both through one helper (e.g. `settlePlantingSeed(state, order, request)`)
  that consumes, posts, and stamps atomically, and add an invariant reconciling
  `seedSettled` orders with their ledger memo.
- Positive regression: a queued order promoted after creation posts exactly one seed ledger entry.
- Negative regression: re-running settlement on a settled order is a no-op.
- Re-verified: tool writer `markPlantingSeedSettled` (`registry-work-order-planting.ts:171-186`,
  called at `:1613,:1640`) and scheduler writer (`scheduler/index.ts:1382-1385`, guarded by
  `:1330`); readers are the scheduler guard and `inputMarketObservation`
  (`input-market.ts:1574-1580`), which also suppresses the seed-shortage alert once settled
  (source-verified). `consumeSeedInventoryForPlantOrder` additionally dedupes inventory
  consumption per work-order id (`input-market.ts:1492-1503`), but the ledger posting has no
  such once-key, so the reconciliation invariant is still missing.

## Checked and clear

- Capacity derives from real payroll/fleet (`capacity.ts:326-389`).
- Activation binds or queues (`registry-work-order-activation.ts:1060-1080`).
- Queued orders do not spend seed (`registry-work-order-planting.ts:1565-1583`).
- Bound orders settle seed once with a shortage fallback (`scheduler/index.ts:1327-1386`).

## New findings (enhancement pass)

## NEW-01 (Low, source-verified) Empty machine fleet still reports one machine slot

- File/symbol: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
  (`capacity.ts:374-377`); surfaced by `src/farmbench/engine/observe-views.ts:3633-3643`
  (`capacity.machineSlots`) and `src/farmbench/tools/registry/scheduler.ts:289-295`
  (`get_action_capacity.machines` / `schedulableMachines`).
- Why: machines fall back to `base.machines` whenever `state.machinery.machines.length === 0`,
  so a farm that has sold its whole fleet still reports one machine slot. `lat.md/scheduler.md`
  (Capacity) says `DEFAULT_CAPACITY_RESOURCES` is "a floor/fallback, never a phantom slot", and
  the trucks comment says the base is for callers with no state - but the machine branch applies
  it to a real state with an empty fleet. Dispatch and activation cannot use the slot
  (activation requires an owned machine, `registry-work-order-activation.ts:192-197`), so this
  is a misleading readout, not a minted binding.
- Exact fix: derive machines from the fleet for every state
  (`machines: serviceable.length - grounded`) and keep `base.machines` only for callers that
  pass no machinery state; or, if the floor is intentional, correct the lat.md sentence and
  rename the `get_action_capacity`/observation fields to say "fallback machine allowance".
- Positive regression: a farm with zero machines reports `machineSlots: 0` and
  `schedulableMachines: 0`, and crop work queues with `NO_CAPABLE_EQUIPMENT`.
- Negative regression: a farm with one serviceable delivered machine still reports exactly one
  machine slot.

## Enhancement pass summary

| Finding | Disposition | Evidence |
|---|---|---|
| F04-1 | Confirmed | `dispatcher.ts:395-398` (source-verified) |
| F04-2 | Confirmed | `registry-work-order-activation.ts:1071-1079` vs `registry-work-orders.ts:2603-2611` (source-verified) |
| F04-3 | Confirmed | `registry-work-order-planting.ts:1613,1640`; `scheduler/index.ts:1330,1382-1385`; `input-market.ts:1580` (source-verified) |
| NEW-01 | New (Low) | `capacity.ts:374-377`; `observe-views.ts:3639`; `registry/scheduler.ts:289-291` (source-verified) |

Counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new. Every material claim above is
source-verified; runtime was not re-probed (no dispatcher probe authorized; fixed setup would be
seed 42, current ruleset, "standard diversified farm", 365 days).
