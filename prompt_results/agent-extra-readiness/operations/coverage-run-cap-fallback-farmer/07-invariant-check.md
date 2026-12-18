# Stage 7 — Invariant check

**Question:** does `assertCoverageInvariants` hold after each zone commit?

**Verdict: yes — this part of the lens is genuinely live and well-wired.**

## What works (source-verified)

- `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` (:1455–1526) enforces:
  `doneAcres ∈ [0, orderAcres]`; `progressPct === doneAcres/orderAcres*100` within `1e-6`;
  `doneRuns.length ≤ WORK_ORDER_MASK_RUN_CAP (512)` (:1472); integer, non-empty rectangles with
  `r1/r0` and `c1/c0` positive and coordinates ≤ `WORK_ORDER_MASK_CELL_CAP (100_000)` (:1481–1494);
  per-run and cumulative run area ≤ the cell cap (:1495–1502); lexicographic `(r0,c0)` order
  (:1503–1506); pairwise non-overlap including the nested-in-a-wider-earlier-run case
  (:1507–1517); and zone progress `0..100` (:1521–1525). It accepts both permille bands and true
  cell-mask runs.
- Caller chain during a tick: `advanceWorkOrder` calls it on every advance (:1327) and on the
  zero-hours path (:1186) → scheduler zone commits (`applyZoneCompletion` → `commitZone`,
  `scheduler/index.ts:1147–1156`) → `applyEffects(next, effects)` (:1557–1559) which calls
  `assertStateInvariants` (`src/farmbench/engine/effects.ts#applyEffects`, :105–117) →
  `src/farmbench/engine/state/invariants.ts#assertStateInvariants` loops **every** work order with
  coverage and calls `assertCoverageInvariants`, wrapping failures with the order id (:178–187) →
  a final `assertStateInvariants(next)` at `scheduler/index.ts:1578`. So a zone commit cannot land
  in state with invalid coverage.
- The human-facing truth view re-checks independently: `src/_elysia/app/src/sessions/observation.ts:6047–6072`
  builds `workOrderTruth` from `state.workOrders` and publishes `coverageInvariants: 'pass'|'fail'`
  by calling `assertCoverageInvariants(truth)` on read; `coverage-receipt.tsx#coverageMapState`
  withholds the map on `invariants === 'fail'` (:92–94). The dashboard also publishes
  `coverageCaps` (:5205–5209).
- Committed artifacts (inspected, not run): `tests/unit/engine/work-orders-zones.test.ts:400`
  asserts a tampered unsorted/overlapping run set throws `/sorted/`; :675, :704, :763 assert the
  full/cell-cap paths do not throw.

## Gaps

- **F9 [Low] — O(n²) pairwise scan.** Every advance compares each run with all earlier runs
  (:1507–1517), up to 512² checks. In practice the live mask has ≤2 runs (Stage 4), so this is a
  defensive-cost finding, not a current performance problem. A row-interval sweep would remove it.
- `commitZone` itself (:1380–1392) only stamps the commit bit and does not call
  `assertCoverageInvariants`; correctness relies on the surrounding advance/effect/invariant-hub
  chain. This is acceptable for the live path but means an external caller of `commitZone` gets no
  immediate check — the next validated commit catches it.

## Fix

- Replace the pairwise loop with a sorted row-interval sweep (runs are already lexicographically
  ordered) so overlap detection is O(n log n) and independent of the unreachable run cap.
- Optionally call `assertCoverageInvariants` inside `commitZone` for direct-call fail-fast parity.

**Evidence:** source-verified (`work-orders.ts:1455–1526,1186,1327,1380–1392`; `scheduler/index.ts:1147–1156,1557–1578`;
`effects.ts:105–117`; `invariants.ts:178–187`; Elysia observation view; committed test inventory).
