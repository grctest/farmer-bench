# Findings and fixes — sorting, preemption and the two coverage-mask caps

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` probe that produced the observed result. All probe outputs are summarized in [README.md](README.md); raw stdout is at `/tmp/opencode/probe-operations-05/probe-output.txt`.

---

## F1 — Critical: preempted orders are stranded with no machine and no resumable transition

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority:1158-1194` (lines 1182-1191) pauses the displaced order as `paused_operator`, sets `machineId: null`, `operatorId: null`, `stale: true`. `ALLOWED['paused_operator']` (work-orders.ts:337) permits only `active|cancelled|failed`, so `reserveWorkOrder:471` cannot rebind a machine. `resumeWorkOrder:553-578` rejects `machineId === null` (line 565); `activateWorkOrder:486-504` rejects missing bindings (line 491).

**Live-caller chain:** `index.ts#preemptQueuedOrder:702-738` calls `preemptForHigherPriority` at line 723, reached from `index.ts:584` inside `runScheduler`; `index.ts#createSchedulerSystem` runs it in the canonical tick (`lat.md/simulation.md#Tick ordering`). Recovery loops that *would* rebind stale orders skip it: the binding-handover loop at `index.ts:766-790` filters only `paused_weather`/`paused_zone_blocked` (lines 769-770), and the operator-recovery loop at `index.ts:853-861` requires `pausedReason === 'machine breakdown'` (line 859). `carry-over.ts#reassignStaleMachine:193-204` is the only rebinding helper and its sole caller is `index.ts:787` behind that weather/zone filter. The tool path `registry-work-order-activation.ts#activateOperationWorkOrder:60-809` branches on `paused_operator` at line 727 and calls `resumeWorkOrder(order, …)` (line 728) with the order's stored (null) machine, ignoring the `machine_id` argument it validated at lines 91-94; the catch at line 801 returns `VALIDATION_ERROR`.

**`--seed 1` probe:** `C_PREEMPT ids=["LOW"] status=paused_operator machine=null operator=null stale=true`; `C_RESUME_resume = THROW cannot resume a work order without a machine`; `C_RESUME_activate = THROW active work order requires a machine and operator`; `C_RESUME_reserve = THROW invalid work order transition: paused_operator -> reserved`; `J_TOOL_RECOVER code=VALIDATION_ERROR reason="cannot resume a work order without a machine" status=paused_operator`.

**Impact:** "preempted orders ... are marked stale, so resuming them follows the same free-machine path as hold expiry" (work-orders.ts JSDoc 1152-1157) is false. Urgent work takes the machine and the displaced lower-priority order can never dispatch again within the season — destroyed work and wasted inputs with no alert, no auto-recovery and no tool recovery.

**Fix:** (1) change `preemptForHigherPriority` to release via `queueWorkOrder(order, 'preempted by …')` (status `queued`, machine/operator null, preserve `stale`) so normal `selectNextQueuedOrder` dispatch (`index.ts:517`) reconsiders it; OR (2) include `paused_operator && stale === true` in the handover filter at `index.ts:766-790` so `reassignStaleMachine` rebinds a free machine and add `paused_operator → reserved` to `ALLOWED` (work-orders.ts:337) so tool re-binding works; (3) make `activateOperationWorkOrder:727-734` call `reserveWorkOrder(order, machineId, operatorId)` first when `order.machineId === null`; (4) add a regression test that a preempted order re-dispatches in the same season and that the tool recovers it with a supplied `machine_id`.

---

## F2 — High: the fallback note is never emitted in production; both `advanceWorkOrder` callers omit `onNote`

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder:793-798` declares an optional 4th parameter `onNote`; `#noteMaskFallback:636-642` emits `WORK_ORDER_MASK_FALLBACK_NOTE` only through that sink. The comment at line 627 states the note is "asserted by tests via the advanceWorkOrder note callback."

**Live-caller chain:** (a) `index.ts:438` `advanceWorkOrder(order, productiveHours, completedClock.ticks)` inside `runScheduler`, reached from `createSchedulerSystem` on every tick; (b) `tools/registry/scheduler.ts:604` `advanceWorkOrder(…)` in the `verify_field` tool handler. Neither passes a 4th argument. A repo-wide search finds `onNote` supplied only in `tests/unit/engine/work-orders-zones.test.ts`.

**`--seed 1` probe:** `E_RUNCAP` proves the note works when a sink is supplied — `notes=["[work-orders] mask cap exceeded; falling back to permille bands: RUNCAP (2574 runs over cap)"]` — and `F_CELLCAP` shows `(161874 cells over cap)`. But `H_TOOLS` found 427 tools with no coverage/mask/fallback tool, and `I_OBS` shows the observation carries no fallback field. So the note reaches no agent-visible surface in a real run.

**Impact:** `lat.md/scheduler.md#Coverage encoding and zone commits` promises "a logged fallback"; on every production path there is no log and no notice. An agent cannot tell that a cap — not its chosen `cellM` — forced permille bands.

**Fix:** (1) thread an `onNote` callback from `createSchedulerSystem`/`runScheduler` into `advanceWorkOrder` at `index.ts:438` that posts a bounded state notice or `PostEffect` keyed by order id with the reason string; (2) do the same at `registry/scheduler.ts:604` and return the notice in the tool result; (3) expose the reason through `buildObservation` (see F5); (4) add a dispatcher probe asserting the notice appears after a cap crossing in a `--seed 1` season.

---

## F3 — High: `cellM = 1` alone exceeds the cell cap on the default opening field and silently downgrades the mask

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder:652-665` returns `null` whenever `grid.cells > WORK_ORDER_MASK_CELL_CAP` (line 662); `#advanceWorkOrder:885-893` computes continuous `cells = areaSqM / cellM²` for the note. `cellM: 1` is an explicitly accepted tool argument (`tools/registry-work-order-zones.ts:257-260`) and a documented ruleset option (root `README.md:14`). The canonical opening farm has one 40-acre field (`createRun({seed:'1'})`, `lat.md/state-model.md#Opening scenarios`).

**Live-caller chain:** zone-work-order creation `registry-work-order-zones.ts#planForZoneRequest:257-260` → `registry-work-orders.ts:282,349-350` (stores `cellM`) → `createWorkOrder:346` (coverage with that `cellM`) → `runScheduler` → `advanceWorkOrder:866` → `coverageGridForOrder:652`.

**`--seed 1` probe:** `A_OPENING_FIELDS acres=[40]`; `A_CELL cellM=1 acres=40 gridCells=162409 gridCols=403 coverageGrid=NULL` versus `cellM=5 gridCells=6561 coverageGrid=grid` and `cellM=10 gridCells=1681 coverageGrid=grid`; `F_CELLCAP cellM=1 grid=NULL continuousCells=161874 notes=["… (161874 cells over cap)"]` versus `cellM=5/10 grid=grid notes=[]`.

**Impact:** the agent's finest-resolution choice is unusable on the default field: it always produces permille bands, and because of F2 the downgrade is invisible in production. The prompt's suspected seam ("fallback is driven by caps, not raster resolution") is only half true: resolution × acreage crosses the cap at the shipped default acreage.

**Fix:** (1) raise `WORK_ORDER_MASK_CELL_CAP` to at least the default-field footprint at `cellM=1` (~163k cells) if 1 m masks are meant to ship, or (2) reject `cellM=1` at zone-work-order creation for fields whose cell count exceeds the cap with an explicit `MASK_RESOLUTION_UNSUPPORTED` result naming the coarsest supported `cellM`; (3) surface the fallback reason per F2/F5 so the agent can see why bands were used.

---

## F4 — Medium: the cell-cap boundary has a silent-null band where the grid is dropped but no note is emitted

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder:658-662` drops the grid using the *ceiled* grid geometry (`grid.cells = ceil(side/cellM)²`, `grid.ts#createGridRef:63-74`), while `#advanceWorkOrder:886-891` decides whether to note using the *continuous* area (`areaSqM / cellM²`). The ceil-based count crosses 100000 earlier, leaving an acreage band where the grid is null yet the continuous cells are under the cap — so the `else` branch at line 885-893 has no note to emit.

**Live-caller chain:** `runScheduler` → `advanceWorkOrder:866` → `coverageGridForOrder:652` (grid decision) and `advanceWorkOrder:890` (note decision); both consumed by the same zoned-order advance at `index.ts:438`.

**`--seed 1` probe:** `F_SILENT_NULL {"acres":24.674999999998427,"cells":99856.18}`; `F_SILENT_NULL_NOTES grid=NULL notes=[]` — the grid is silently null at ~24.675 acres with 99,856 (<100,000) continuous cells.

**Impact:** a narrow but real parameter band produces the exact "cell-cap grid helper returns `null` silently" seam: no cell mask and no fallback evidence, so the agent cannot even know coverage degraded.

**Fix:** compute the note from the same quantity used to drop the grid — e.g., have `coverageGridForOrder` return a discriminated result `{grid|reason:'cells'|'resolution'|'cols'}` (or expose `gridCellsForOrder`) and have `advanceWorkOrder` emit the note whenever `coverageGridForOrder` returns null for a cap reason, regardless of the continuous recomputation. Add a boundary test at `acres ≈ 24.675, cellM=1`.

---

## F5 — Medium: observation omits `doneRuns`, `cellM` and the fallback reason; the presentation helper that exposes them is never called in production

**File/symbol:** `src/farmbench/engine/observe.ts#WorkOrderObservation:386-404` and `#buildObservation:1583-1605` project only `zoneId`, `zoneProgress`, `doneAcres` (via `zoneWorkOrderSlice`). `work-orders.ts#workOrderCoverageView:978-994` is the helper that returns `doneRuns` and `cellM` — its only references are `tests/unit/engine/work-orders-zones.test.ts:32,85,346,716`, with no `src/` caller. `tools/registry/observe.ts#get_work_orders:368-387` returns raw `state.workOrders`, so `doneRuns` is technically visible but as unannotated raw runs with no indication that a cap forced them.

**Live-caller chain:** `buildObservation` ← provider prompt loop / dispatcher observation; `get_work_orders` ← dispatcher tool registry. Neither calls `workOrderCoverageView`; neither annotates a fallback.

**`--seed 1` probe:** `I_OBS_WORKORDER_KEYS=["id","operation","fieldId","status","progressPct","pausedReason","priority","dueDay","machineId","operatorId","acres","domain","enterpriseId","zoneId","zoneProgress","doneAcres"] hasDoneRuns=false hasCellM=false hasFallbackNote=false`; `H_TOOLS` shows no coverage-dedicated tool.

**Impact:** the agent cannot distinguish native permille bands from cap-forced bands, cannot see the `cellM` that produced the mask, and cannot confirm the mask covers the worked prefix — defeating the observability half of this audit's lens.

**Fix:** add `cellM`, a bounded `doneRuns` summary (or its run count) and a `coverageFallbackReason` field to `WorkOrderObservation`, populated by calling `workOrderCoverageView` from `buildObservation:1583-1605`; wire the F2 notice into the same field; add the read-only helpers to the public barrel (F8 of the stage docs) so a verifier can cross-check.

---

## F6 — Medium: `assertCoverageInvariants` does not bound row coordinates

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants:997-1052` checks `r0 ≥ 0`, `r1 > r0`, `c0 ≥ 0`, `c1 > c0`, `c1 ≤ MAX_COVERAGE_COLS` (lines 1019-1030) and lexicographic ordering (1032-1038), but never bounds `r1` against a grid/row maximum.

**Live-caller chain:** called on every zoned advance at `work-orders.ts:826` (no-op hours) and `:910` (post-advance), inside `runScheduler` → `advanceWorkOrder:793`; also called on the silent early return at line 826.

**`--seed 1` probe:** `G_INV sorted = OK`; `G_INV overlap = THROW coverage runs must be sorted and non-overlapping` (guard works); `G_INV farRow = OK (no row bound)` for `{r0:999999, r1:1000000, c0:0, c1:5}`; `G_INV farCol = THROW` for `c1=100001`.

**Impact:** the documented "reject ... out-of-range coordinates" holds for columns only. Impossible row coordinates pass the invariant gate, so a corrupted or adversarial `doneRuns` can survive `assertStateInvariants` and reach snapshots.

**Fix:** pass the expected `GridRef` (or a `MAX_COVERAGE_ROWS` bound symmetric to `MAX_COVERAGE_COLS`) into `assertCoverageInvariants` and check `r1 ≤ grid.rows` and `c1 ≤ grid.cols`; validate the row-span non-overlap between merged runs (currently only `c0 < prevC1` on the same `r0` is checked, lines 1036-1038).

---

## F7 — Low: the sort tie-break and fairness rotation are undocumented and easy to mispredict

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#compareWorkOrderUrgency:1069-1085` orders by `priority desc → dueDay asc → createdTick asc → id`; `#sortWorkOrders:1087-1131` then round-robins enterprises within each priority; `#selectNextQueuedOrder:1235-1250` overrides the head with `longestWaitingQueued:1208` within the top priority/enterprise class. `lat.md/scheduler.md#Work orders:11` only says `sortWorkOrders` "fixes deterministic priority order."

**Live-caller chain:** `sortWorkOrders` ← `carry-over.ts:238` and `index.ts:303,766,795,853`; `selectNextQueuedOrder` ← `index.ts:517` inside `runScheduler`; helpers are public via `public/engine-operations.ts:187-203`.

**`--seed 1` probe:** `B_SORT_EQUAL` gives `C-EARLIERTICK(2), A-EARLYID(5), B-LATEID(5)` (createdTick then id when dueDay ties); `B_SORT_DUE_VS_TICK` puts createdTick 9/dueDay 10 before createdTick 1/dueDay 300; `B_SORT_MIXED` = `E1-P5, E2-P5, E1-P0, E2-P0, E1-P0b`.

**Impact:** sorting is deterministic and priority-descending across enterprises (the guarantee holds), but the "tie-break by created tick then id" mental model fails whenever `dueDay` is set or a long-waiting peer exists. An agent can mispredict which queued order dispatches next.

**Fix:** document the full comparator and the longest-wait override in `lat.md/scheduler.md#Work orders` and in the `sortWorkOrders`/`selectNextQueuedOrder` JSDoc; no code change is needed because behavior is intentional and deterministic.

---

## F8 — Low: the mask helpers and cap constants are absent from the public API surface

**File/symbol:** `src/farmbench/public/engine-operations.ts:187-203` re-exports `advanceWorkOrder`, `sortWorkOrders`, `createWorkOrder`, `completeWorkOrder`, etc., but not `rasterizeOrderCoverage`, `coverageGridForOrder`, `encodeMaskRuns`, `assertCoverageInvariants`, `workOrderCoverageView`, `WORK_ORDER_MASK_RUN_CAP`, `WORK_ORDER_MASK_CELL_CAP` or `WORK_ORDER_MASK_FALLBACK_NOTE`. A search of every `public/*` barrel and `api-manifest.json` finds none of them.

**Live-caller chain:** public surface `index.ts` / `ops-surface.ts` → `public/engine-operations.ts`; the missing symbols are consumed only inside `work-orders.ts` and its unit tests.

**`--seed 1` probe:** grep of public barrels for each symbol returned no matches; `H_TOOLS` found no coverage/mask tool among 427 tools.

**Impact:** an external verifier or an agent restricted to the published API cannot call the mask/raster helpers or read the cap constants, so it cannot independently verify the very guarantees this lens audits.

**Fix:** add the read-only helpers and the three cap constants to `public/engine-operations.ts` (and the matching `engine.ts` barrel), then regenerate `src/farmbench/api-manifest.json` with `bun run api:manifest`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Preemption strands the displaced order: `paused_operator` + null machine; resume/activate/reserve and `activate_work_order` all fail |
| F2 | High | Both production `advanceWorkOrder` callers omit `onNote`; the mask-fallback note is never emitted in a real season |
| F3 | High | `cellM=1` on the default 40-acre field yields 162409 cells, silently downgrading to permille bands |
| F4 | Medium | Silent-null cell-cap band (~24.675 acres) drops the grid with no note because ceil-grid and continuous cell counts disagree |
| F5 | Medium | Observation omits `doneRuns`/`cellM`/fallback reason; `workOrderCoverageView` has no production caller |
| F6 | Medium | `assertCoverageInvariants` accepts out-of-range row coordinates (`r0=999999` passes) |
| F7 | Low | Sort tie-break is `priority → dueDay → createdTick → id` with a longest-wait override; docs omit it |
| F8 | Low | Coverage helpers and cap constants are not exported on the public API surface |
