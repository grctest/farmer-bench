# Stage 8 — Evidence and settlement

**Question:** does the probe show sorting, preemption and both caps producing the documented
behavior in real work-order state, or are the guarantees cosmetic?

## Evidence actually available in this audit

Per operator instruction **no tests, harnesses, CI checks or fixed-seed dispatcher probes were
run**, and no live model/provider API was called. Runtime behavior was **not re-probed**. This
stage therefore answers from live-caller + persisted-state evidence only. Evidence labels:
**source-verified** (current checkout), **committed-artifact** (inspected, not executed).

## What works — source-verified

- **Sorting is live, not cosmetic.** `sortWorkOrders` (`work-orders.ts:1559`) is consumed by
  `scheduler/index.ts:738` (active dispatch), `:1734/:1769/:1871` (queued passes) and
  `carry-over.ts:497` (paused resume). `selectNextQueuedOrder` (`:1731`) is the live chooser and
  its 40-tick starvation branch is published to the agent via `observe-views.ts:4836`.
- **Preemption mutates real state.** `preemptForHigherPriority` (`:1646`) →
  `queueWorkOrder` + `stale: true` + released bindings is reached from
  `scheduler/index.ts#preemptQueuedOrder` (`:1624`, called `:1309`) and its result rebinds
  `byId`, `boundMachineIds`, `boundOperatorIds` and slot counts (`:1336–1349`).
- **Both caps change persisted state, not just a notice.** `advanceWorkOrder` writes
  `coverage.doneRuns`, `coverage.doneAcres`, `coverage.maskDetail` and `zoneProgress` into the
  returned order (`:1309–1326`), which `runScheduler` stores in `byId` and the season commits via
  `FarmState`. Run cap sets `maskDetail: 'run-cap'` (`:1286`); cell cap sets `'cell-cap'` (`:1303`).
  The note is additionally emitted as a `WORK_ORDER_MASK_FALLBACK` effect
  (`scheduler/index.ts:1124–1130`).
- **Agent can see the cap-vs-resolution decision.** `get_work_orders` returns raw order rows
  (including `coverage.doneRuns`, `coverage.cellM`, `coverage.maskDetail`), and the observation
  slice publishes `coverageNote.reason/capValue`. So the agent can tell a cap (not `cellM`) forced
  permille bands.
- **Settlement consequence is real.** Mask representation never changes `doneAcres` or
  `progressPct`, and `assertCoverageInvariants` (`:1455`) runs before persistence, so a bad mask
  fails the phase boundary instead of settling a wrong fraction.

## Gaps / findings

- **F1:** the committed mask is rasterized on a synthesised square; real field geometry and the
  polygon rasterizer have no live caller, so the "coverage" is geometrically fictional even
  though acres are exact.
- **F2:** at the exact cell-cap boundary the note can be missing (`maskDetail: 'unavailable'`),
  so the durable evidence that a cap forced permille is absent precisely where it matters.
- **F4:** preemption emits no agent-visible effect; discovery is by polling order state.
- **F5:** no committed test drives a real >512-run mask through `advanceWorkOrder`; the run-cap
  branch is verified by inspection only. (committed-artifact:
  `work-orders-zones.test.ts:412–429`, `p2-capacity-night-controls.test.ts:638/664`,
  `enh-slice-19.test.ts:159–173`.)
- Overall: the guarantees are **live in state**, not cosmetic; the deficiencies are in geometric
  truth (F1), boundary observability (F2), event visibility (F4) and test evidence (F5).

## Recommended probe (documented, not executed here)

A script probe under a non-test location should, with a fixed `--seed 1`: (a) create two orders,
set priorities via `reorder_work_order`, and assert `sortWorkOrders` on the resulting queue is
priority-desc with deterministic due/created/id ties; (b) preempt a lower-priority active order
and assert machine/operator released and `stale` set; (c) build a 40-acre order at `cellM: 1` and
assert `coverageGridForOrder` is null, the note says cell-cap and bands are permille; (d) build a
multi-zone 1 m mask with >512 encoded runs and assert the run-cap note and `maskDetail`; (e) feed
`assertCoverageInvariants` sorted, overlapping and out-of-range run sets. This is deliberately
left as a **documented probe specification**, not run, per the operator's test ban.

## Evidence

source-verified throughout; committed-artifact test files inspected only; no runtime-probed rows.
