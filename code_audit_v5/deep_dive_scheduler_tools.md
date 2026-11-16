# Deep Dive — Scheduler, Work Orders, and Tools

The scheduler converts crew and machines into progress; the tool layer is how agents request it. Both are large and central, and both have avoidable complexity.

---

## 1. Scheduler pipeline

`engine/scheduler/index.ts#runScheduler` (`:196`) runs each tick:

1. Resume weather-paused orders (`resumeWeatherPausedOrders`).
2. Partition active vs queued vs paused.
3. Bound capacity from machines/crew (`boundMachineIds`, `boundOperatorIds`).
4. Advance each active order, looking up field/machine/operator by `.find`.
5. Pause on weather/capacity, promote queued orders via `selectNextQueuedOrder`.
6. Commit zone completions (`scheduler/zone-commit.ts`).
7. Return effects/telemetry.

**Complexity hotspots**

| Operation | Cost | Location |
|-----------|------|----------|
| `state.fields.find` per order | O(fields) | `scheduler/index.ts` loop |
| `state.machinery.machines.find` per order | O(machines) | same |
| `selectNextQueuedOrder` filter + sort + filter | O(n log n) per promotion | `work-orders.ts:1141` |
| `boundMachineIds`/`boundOperatorIds` | O(orders) | `work-orders.ts:1156`/`:1171` |
| `sortWorkOrders` copy+sort | O(n log n) | `work-orders.ts:1021` |

With 100s of orders and dozens of assets this is fine; with realistic long runs and multi-zone work it becomes the dominant engine cost. It is also easy to make non-deterministic if any index iteration order leaks in — the explicit sort is protective, so any index refactor must preserve tie-breaks.

**Recommendation:** build lookup `Map`s once per pass; maintain a priority heap for queued orders with `sortWorkOrders` as the tie-break oracle. Add a scaling test (e.g., 500 orders) asserting identical output.

---

## 2. Coverage and zone commits

Work-order coverage is a raster mask bounded by `WORK_ORDER_MASK_CELL_CAP = 100_000` (`work-orders.ts:582`) and `WORK_ORDER_MASK_RUN_CAP = 512` (`:584`). Mask encoding uses run-length encoding (`encodeMaskRuns`, `:684`). Coverage fallback logs a stable note (`WORK_ORDER_MASK_FALLBACK_NOTE`, `:588`) via `console.warn` (`:593`).

**Strengths:** caps exist, masks are deterministic, zone commits are explicit (`commitZone`, `:914`), and invariant checks exist (`assertCoverageInvariants`, `:948`).

**Concerns:**

* `console.warn` is the only signal for mask fallback. It is asserted by tests, but operators only see it if logs are captured. Prefer recording a `FallbackWarning` in state/manifest alongside the log.
* Coverage representation is duplicated between scheduler coverage masks and spatial coverage masks (`engine/spatial/coverage.ts`). They serve different layers, but the naming invites confusion; document the distinction in `lat.md`.
* Zone completion mutates through `applyZoneCompletion`; ensure the grid dirty/rollup notification is always paired (see `globalRollupCache` wiring finding).

---

## 3. Tool registry scale

The registry declares ~237 distinct tool names (unique `name:` literals across `tools/registry/**` and livestock files), with ~109 available in every phase. `tools/registry.ts#TOOL_REGISTRY` sorts by a manual `order` number and builds name/phase indexes.

**Risks:**

* **Duplicate order numbers are not asserted.** `registry.ts:211` sorts but never checks uniqueness; two tools with the same order silently rely on sort stability.
* **Generated schemas skip strict validation.** `tool-validation.ts` bypasses generated schemas during migration; `registry.ts:121` builds fallback schemas. The asymmetry is intentional but under-tested.
* **Prompt cost.** `providerToolsForSession` sends all phase-available tools; `session.ts` accounts tool schema chars against the prompt budget. A large surface increases token cost and tool-selection error.

**Recommendations:**

1. Assert unique `order` at module load (or derive it from `(phase, domain, name)`).
2. Add a registry integrity test that every non-placeholder tool has a schema, a handler, and a unique `(name, phase)` pair.
3. Introduce curated tool shortlists (CP-18) while keeping the full registry authoritative; record the shortlist hash in provenance.

---

## 4. Giant action handlers

`manageLivestock` (`tools/livestock/registry-livestock.ts:56`) is 1,150 lines and allowlisted by `scripts/check-function-length.ts:7`. `manageLivestockHusbandry` (1,100) and `manageLivestockFollowups` (950) follow the same pattern.

**Why it matters:** each branch has its own validation, mutation, and error mapping. Reviews skim; branch parity is hard to prove; merge conflicts concentrate. This is the single highest-risk code in the tool layer.

**Dispatch-table refactor (behavior-preserving):**

```ts
// BEFORE
switch (action) {
  case 'feed': { /* ~80 lines, returns code */ }
  case 'move': { /* ~120 lines */ }
  // ...
}

// AFTER
type Handler = (state: FarmState, args: unknown, ctx: ToolCtx) => ToolInvocationResult;
const ACTIONS: Readonly<Record<string, Handler>> = {
  feed: feedLivestock,
  move: moveLivestock,
  // ...one entry per existing case, bodies moved verbatim
};
export function manageLivestock(state, args, ctx) {
  const action = readAction(args);
  const handler = ACTIONS[action];
  return handler === undefined ? unknownAction(action) : handler(state, args, ctx);
}
```

**Acceptance:** a table-driven test enumerates every action in the old switch and asserts the same result envelope shape, same success/error codes, and same state hash for a fixed fixture.

---

## 5. Dispatcher interaction costs

Per round, `invokeBatch` (`runner/dispatcher.ts:1381`) does:

1. Validate batch size/ordering.
2. `snapshotSessionMutable` (`:1399`) — clones every grid entry (`session-snapshot.ts:54`) and queries `checkpointRun` (3 `SELECT MAX`).
3. Invoke each call, building a **full envelope** each time (state hash + NAV + available tools).
4. On failure, truncate persisted rows after the checkpoint.

This is where scheduler/tool work meets persistence, and it is the most expensive per-round path in realism runs. See `performance_concurrency.md:6`–`:8` for the fixes (lightweight envelopes, commit watermarks in session, avoid unnecessary grid clones).

**Grid clone note:** `cloneGridStore` deep-clones rasters per batch. For 1 m grids this can be megabytes per round. A copy-on-write or dirty-chunk snapshot would preserve rollback semantics at far lower cost.

---

## 6. Scheduling and tooling grade impact

| Improvement | Current pain | Expected effect | Proposal |
|-------------|--------------|-----------------|----------|
| Index assets once per pass | O(orders × assets) | Lower tick cost; stable budgets | CP-14 |
| Priority heap for queued | O(n log n) per promotion | Better scaling with many orders | CP-14 |
| Dispatch tables | 1,150-line branches | Reviewable, testable, gate-green | CP-08 |
| Unique order assertion | Silent duplicate order | Deterministic registry | CP-09 |
| Curated tool shortlists | Token/selection cost | Better model signal | CP-18 |
| Lightweight batch envelopes | Discarded hash/NAV work | Large dispatch win | CP-03 |
| In-session checkpoints | 3 queries/round | Fewer DB round-trips | CP-12 |

These are additive changes; no handler, tool, or order is removed.
