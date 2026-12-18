# Findings and fixes — sorting and rasterization

**Verdict: READY-WITH-GAPS.** Deterministic sorting, preemption and both mask caps are live on the
scheduler tick and change persisted work-order state; the agent can read the cap decision. The
gaps are geometric truth (masks are rasterized on a synthesised square), a narrow cell-cap
boundary where the fallback note is silently lost, an unobservable preemption event, and missing
real-mask test evidence.

Severity key: **Medium** = the documented guarantee is materially weakened/partly unobservable on
the default path; **Low** = localised seam, hardening or evidence gap. All findings are
**source-verified** in the current checkout unless labelled committed-artifact.

---

## F1 [Medium] Coverage masks use a synthesised square field; real geometry and the polygon rasterizer are dead

- **Where / live-caller chain:** `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`
  (:1146) calls `coverageGridForOrder(order)` with no geometry at :1244–1247. Live callers pass no
  `coverageOptions` (the 6th parameter, :1157): `src/farmbench/engine/scheduler/index.ts:1120`
  passes 4 args; `src/farmbench/tools/registry/scheduler.ts:858` passes 4, `:899` passes 3.
  `coverageGridForOrder` synthesises `widthM = lengthM = sqrt(acres * 4046.8564224)` (:956–960).
  `src/farmbench/engine/run-config.ts#polygonCoverageMaskingEnabledFor` (:314) and
  `#coverageGeometryFromFieldEnabledFor` (:320) have **no callers** in `src/`; `zoneStepPolygon`
  (:1054) and `spatial/coverage.ts#rasterizePolygon` are not reached from a live advance.
  `lat.md/spatial-internals.md:61` documents the dead flags.
- **Why it matters:** zone column slices and worked prefixes map onto a fictional square. A long
  narrow field's mask is geometrically wrong even though acreage stays exact, and polygon
  coverage has no effect in normal runs. Agent-visible `coverage.maskDetail: 'full'` overstates the
  fidelity of the map.
- **Exact fix:** in `engine/scheduler/index.ts` near :1120, build `coverageOptions` from the
  order's field (`field.widthM`/`field.lengthM`, available at `tools/registry/scheduler.ts:836`)
  and from `run-config.ts#coverageGeometryFromFieldEnabledFor` /
  `#polygonCoverageMaskingEnabledFor` (make those getters live); pass it as the 6th argument to
  `advanceWorkOrder` on every live call path. Add `geometrySource: 'synthesized-square'|'field'|'polygon'`
  to `coverage.maskDetail`/`workOrderCoverageNote`. Add a script probe asserting an elongated
  field yields column slices matching its real width (documented, not run here).
- **Evidence:** source-verified (call sites + zero-caller grep on both getters) + doc-asserted.

## F2 [Medium] At the cell-cap boundary the fallback note can be silently dropped

- **Where / live-caller chain:** `work-orders.ts#coverageGridForOrder` (:930) refuses the grid when
  `grid.cells = ceil(sqrt(A)/cellM)² > WORK_ORDER_MASK_CELL_CAP` (:975–977, cap :896), but the
  null branch of `advanceWorkOrder` (:1291–1306) re-derives the reason from
  `cells = areaSqM / (cellM²)` (:1294–1295). At `cellM: 1`: `316² = 99856 ≤ 100000`,
  `317² = 100489 > 100000`, so for `A ∈ (99856, 100000]` m² (≈24.672–24.71 acres) the grid is
  `null` while `cells ≤ cap`; neither `unsupported-resolution` nor `cell-cap` matches, so
  `noteMaskFallback` is not called and `maskDetail` stays `'unavailable'`. Same band at 5 m and
  10 m. Live caller: `scheduler/index.ts:1120` (and the effect sink :1124–1130).
- **Why it matters:** this is the exact seam the prompt asks about — at the documented 100000-cell
  boundary the agent cannot tell that a cap, not resolution, forced permille bands; the durable
  `coverageNote.reason` is absent and only a generic `'unavailable'` map state remains.
- **Exact fix:** derive the reason from the same authority as the refusal. Export
  `coverageGridRefusalReason(order, geometry)` from `work-orders.ts` and use it in both
  `coverageGridForOrder` and `advanceWorkOrder`'s null branch; or at :1294 recompute
  `createGridRef(order.fieldId, widthM, lengthM, cellM).cells > cap` instead of `A / cellM²`.
  Then every null grid emits a note and a non-`unavailable` reason.
- **Evidence:** source-verified (two constants/formulas + arithmetic from `ACRES_TO_SQM` :889 and
  `spatial/grid.ts#gridGeometryFor` :43). No runtime probe.

## F3 [Low] `coverageGridForOrder` returns bare `null` for five distinct refusal reasons

- **Where:** `work-orders.ts#coverageGridForOrder` (:930) has `return null` at :950 (unsupported
  cellM), :951–953 (bad acres/area), :958 (bad synthesised side), :974 (bad geometry), :976 (cap).
  Only `advanceWorkOrder` re-derives which one fired (:1298–1304).
- **Why it matters:** any other caller sees an undifferentiated `null`; cap, resolution and
  geometry errors are indistinguishable (and F2 shows even the advance path can mis-derive).
- **Exact fix:** return `{ ok: true, grid } | { ok: false, reason: 'cell-cap' |
  'unsupported-resolution' | 'invalid-geometry' }`, with the current overloads kept as a
  compatibility wrapper; update `advanceWorkOrder` and the public barrel
  `src/farmbench/public/engine-operations.ts` if the symbol is pinned.
- **Evidence:** source-verified.

## F4 [Low] Preemption is silent and has a divergent duplicate implementation

- **Where / live-caller chain:** `work-orders.ts#preemptForHigherPriority` (:1646) →
  `scheduler/index.ts#preemptQueuedOrder` (:1624, calls it :1676) → dispatch loop (:1309)
  installs `preempted.orders` and updates bindings (:1336–1349) with **no** `effects.push` for
  the displaced id. Separately `index.ts#queuePreemptedHolder` (:1604) writes `status: 'queued'`,
  clears bindings and `pausedDay`/`pausedYearIndex` directly for `paused_operator` holders and
  equal-priority squad rotation (:1662–1674), bypassing `queueWorkOrder`/`assertTransition`.
- **Why it matters:** the agent only discovers preemption by polling order state; two preemption
  paths can drift (one gated by the transition table, one not).
- **Exact fix:** at `scheduler/index.ts:1338`, push an `emit` effect
  `{ code: 'WORK_ORDER_PREEMPTED', message: \`${preemptedId} preempted by ${order.id}\` }`
  (mirror :1124–1130). Route `queuePreemptedHolder` through `queueWorkOrder` or document why the
  direct write is needed.
- **Evidence:** source-verified.

## F5 [Low] No committed test drives a real >512-run mask through `advanceWorkOrder`

- **Where (committed-artifact, inspected not executed):**
  `tests/unit/engine/work-orders-zones.test.ts:412–429` stamps `maskDetail: 'run-cap'` by hand;
  `tests/unit/engine/p2-capacity-night-controls.test.ts:638,664` uses `cellM: 7` (unsupported
  resolution, so it exercises `unsupported-resolution`, not the run-count branch);
  `tests/unit/engine/enh-slice-19.test.ts:159–173` checks `assertCoverageInvariants` against a
  synthetic 513-run array, not `encodeMaskRuns` from a real mask. The 40-acre cell-cap test
  (`work-orders-zones.test.ts:725–762`) **does** cover the cell-cap branch.
- **Why it matters:** the run-cap branch (`work-orders.ts:1282–1290`) could regress silently;
  "observable" rests on inspection only.
- **Exact fix:** add a bun script probe (not a test run in this audit) that builds a multi-zone
  order at `cellM: 1`, advances until `encodeMaskRuns` returns >512 runs, and asserts the note
  reason `runs over cap`, `maskDetail: 'run-cap'`, permille bands and unchanged acres math.
- **Evidence:** committed-artifact (test bodies) + source-verified branch.

## F6 [Low] 1 m cell masks are only possible under ~24.7 acres

- **Where:** `WORK_ORDER_MASK_CELL_CAP = 100_000` (`work-orders.ts:896`) vs
  `coverageGridForOrder` (:975). Default work-order `cellM` is 10 (`:634`, `:949`), so normal
  40-acre default fields (`engine/scenario.ts:710`) keep a true 10 m mask; an agent choosing
  `cellM: 1` on those fields always gets permille.
- **Why it matters:** the prompt asks to vary `cellM` independently; with the cap, "true cell
  coverage at 1 m" is unavailable for most real fields and only `maskDetail: 'cell-cap'` records it.
- **Exact fix:** raise the cap or encode sparse cell chunks so large fields retain cell truth;
  document the ~24.7-acre 1 m boundary in `lat.md/scheduler.md#Coverage and zones` (prompt's
  figure matches the arithmetic).
- **Evidence:** source-verified + doc-asserted (prompt figure).

## F7 [Low] Queued views publish fairness but not the computed dispatch rank

- **Where:** `observe-views.ts:4836` publishes `fairness: { waitTicks, starvationWaitTicks,
  longestWaiting }`, and `WorkOrderObservation` (`observe.ts:1949`) publishes `priority`, `dueDay`,
  `createdTick`, `enterpriseId`. No field carries the rank from `sortWorkOrders` (`work-orders.ts:1559`).
- **Why it matters:** the agent can see why starvation promotes an order but not why one queued
  order outranks another under the deterministic comparator/enterprise round-robin.
- **Exact fix:** in `observe-views.ts#workOrders` (~:4823), call `sortWorkOrders` once on the
  non-terminal queue and index it; add advisory `dispatchRank` to queued observations.
- **Evidence:** source-verified.

## F8 [Low] `assertCoverageInvariants` uses an O(n²) overlap scan on every advance

- **Where:** `work-orders.ts#assertCoverageInvariants` (:1507–1517) compares each run against all
  earlier runs (up to 512 → ~130k comparisons) at :1186 and :1327.
- **Why it matters:** performance hazard across 1,460 ticks and many orders, not a correctness gap.
- **Exact fix:** sweep lexicographically ordered runs by row with an interval set, or compare each
  run only against earlier runs whose `r1 > run.r0`, giving O(n log n)/O(n·k).
- **Evidence:** source-verified.

---

## Verified working (source-verified)

- `work-orders.ts#sortWorkOrders` (:1559) is a deterministic total order (priority desc, due,
  createdTick, id) with per-priority enterprise round-robin; live callers `scheduler/index.ts:738,
  1734, 1769, 1871` and `carry-over.ts:497`. `STARVATION_WAIT_TICKS = 40` path in
  `#selectNextQueuedOrder` (:1731) is published via `observe-views.ts:4836`.
- `work-orders.ts#preemptForHigherPriority` (:1646) queues, marks stale and releases machine and
  operator through `queueWorkOrder`/`ALLOWED active→queued` (:786, :562), consumed live at
  `scheduler/index.ts:1676` → `:1309`.
- `work-orders.ts#rasterizeOrderCoverage` (:1018) recomputes a fresh mask from total progress with
  contiguous zone column slices; `advanceWorkOrder` keeps `doneAcres` acres-exact and cross-checks
  the mask (:1272–1281).
- Run cap: `>512` runs emits `WORK_ORDER_MASK_FALLBACK_NOTE` through `onNote`, sets permille bands
  and `maskDetail: 'run-cap'` (:1282–1290); live effect sink at `scheduler/index.ts:1124–1130`.
- Cell cap: `coverageGridForOrder` returns `null` above 100000 cells (:976); the advance path notes
  `cell-cap` and falls back (:1301–1305) — except the F2 boundary band.
- `work-orders.ts#assertCoverageInvariants` (:1455) enforces bounds, lexicographic order,
  non-overlap and both caps on sorted and permille runs, on every advance.
- Agent reads: `get_work_orders` returns raw rows including `coverage.doneRuns`/`cellM`/
  `maskDetail`; `get_observation` publishes `coverageNote.reason`/`capValue` so a cap — not
  `cellM` — is distinguishable.

## Resolved since prior audit

The prior report in this folder was treated as a historical lead only; each claim was re-verified
against current source.

1. **Prior Stage 2 gap "starvation promotion not published" — not a live gap now.** Current
   `observe-views.ts:4836–4840` publishes `fairness` with `waitTicks`, `starvationWaitTicks` and
   `longestWaiting`, and `WorkOrderObservation.fairness` is typed at `observe.ts:1978`. Git blame
   dates this slice to 2026-12-13, i.e. it was present before the prior audit (2026-12-16), so the
   prior claim was inaccurate rather than a fix made after it. Superseded.
2. **Prior F1 (synthesised square / dead geometry getters) — re-verified, still open.** No caller
   of `advanceWorkOrder` supplies `coverageOptions`; both getters still have zero callers.
3. **Prior F2 (`coverageGridForOrder` bare `null`), F3 (24.7-acre 1 m boundary), F4 (silent
   preemption), F5 (run-cap path untested), stage-1 dispatchRank gap, stage-7 O(n²) scan — all
   re-verified, still open** and carried forward above (F3, F6, F4, F5, F7, F8).
4. **Prior Stage 5/8 claim that the `onNote` sink is live — confirmed still true**
   (`scheduler/index.ts:1124–1130`); no change.
5. **New this audit — F2:** the boundary band where the synthesised grid exceeds the cap but the
   advance path's `areaSqM/cellM²` does not, so the cell-cap note is dropped. Not in the prior
   report.

## Runtime probe status

No fixed-seed `--seed 1` dispatcher/script probe was executed, per operator instruction; runtime
behavior was **not re-probed**. Every finding above is backed by a file/symbol pair and, where
applicable, the full live-caller chain (or by an inspected committed test noted as
committed-artifact). The probe specification in
[08-evidence-settlement.md](08-evidence-settlement.md) is left as documentation only.
