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

## Checked and clear

- Capacity derives from real payroll/fleet (`capacity.ts:326-389`).
- Activation binds or queues (`registry-work-order-activation.ts:1060-1080`).
- Queued orders do not spend seed (`registry-work-order-planting.ts:1565-1583`).
- Bound orders settle seed once with a shortage fallback (`scheduler/index.ts:1327-1386`).
