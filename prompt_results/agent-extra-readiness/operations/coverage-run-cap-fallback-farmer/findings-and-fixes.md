# Findings and fixes — coverage run-cap fallback farmer

**Verdict: NOT READY for the narrow lens.** The coverage pipeline is live and invariant-checked,
but the "run cap" boundary is unreachable through the public tool surface, the reachable cell-cap
fallback is resolution-driven, and the fallback note conflates four causes. All findings below are
**source-verified** static evidence with a live-caller chain; no tests were run and the fixed-seed
dispatcher probe was skipped per operator instruction.

Severity order: High → Medium → Low.

---

## F1 [High] The run-cap fallback branch is unreachable through the live public tool path

- **Where (file/symbol + live caller):**
  `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` (:1282–1290, cap check at
  :1283 using `#WORK_ORDER_MASK_RUN_CAP` = 512 at :899). Live caller chain:
  `src/farmbench/engine/systems.ts#createStandardSystems` (:152–174) →
  `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` → `#runScheduler` →
  `advanceWorkOrder(chargeOrder, productiveHours, completedClock.ticks, onNote)`
  (`scheduler/index.ts:1120–1123`) → `onNote` `emit` effect `WORK_ORDER_MASK_FALLBACK`
  (:1124–1130) → `applyEffects` (:1557–1559) → `state.notices`.
- **Why:** the branch's precondition (`encoded.length > 512`) cannot be met by a live order.
  (a) The live caller passes no `coverageOptions` geometry/polygon, so the grid is the square
  synthesis from `work-orders.ts#coverageGridForOrder` (:956–960, :1244–1247).
  (b) `src/farmbench/engine/spatial/grid.ts#gridGeometryFor` (:64–65) gives `cols = ceil(side/cellM)`,
  and `coverageGridForOrder` returns `null` above `WORK_ORDER_MASK_CELL_CAP = 100_000` (:976);
  a surviving square grid therefore has `cols ≤ 316 < 512`.
  (c) `advanceWorkOrder` fills zones sequentially (:1199–1211), so `zoneProgress` has at most two
  distinct non-zero heights; `rasterizeOrderCoverage` builds row-0-anchored rectangles
  (:1024–1050) and `encodeMaskRuns` merges equal-span rows (:1108–1123), yielding ≤2 runs.
  (d) `zoneProgress` has no live tool writer outside `createWorkOrder`/`advanceWorkOrder`, so a
  multi-height staircase cannot be created through tools. The branch exists only for crafted state.
- **Evidence:** source-verified. Committed artifacts (inspected, not run):
  `tests/unit/engine/work-orders-zones.test.ts:412–423` stamps `maskDetail:'run-cap'` by hand and
  `tests/unit/engine/p2-capacity-night-controls.test.ts:625–660` forces a note via unsupported
  `cellM`; neither encodes a real >512-run mask.
- **Fix:** give the run cap a live producer — pass `{widthM,lengthM}` from `state.fields` into
  `coverageGridForOrder` via `coverageOptions.geometry` at `scheduler/index.ts:1120`, add an opt-in
  `polygon` order field with a field-boundary producer, or advance zones proportionally so a
  multi-band mask can exceed 512 runs; then add a `--seed 1` probe asserting the run-cap notice,
  `maskDetail:'run-cap'`, permille `doneRuns` and held invariants. If 512 is only a defensive
  ceiling, stop advertising two live cap boundaries in `lat.md/scheduler.md#Coverage encoding and
  zone commits`.

---

## F2 [High] The cell-cap fallback is resolution-driven, contradicting the lens

- **Where (file/symbol + live caller):**
  `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder` (:949–976, cell cap at :976)
  and `#advanceWorkOrder` cell-cap branch (:1292–1305). Live caller chain: zoned field-work tool →
  `src/farmbench/tools/registry-work-orders.ts#planOperationCapacity` (:690–710,
  `cellM` at :1210–1286) → `src/farmbench/tools/registry-work-order-zones.ts#planForZoneRequest`
  (:240–265, `cellM ∈ {1,5,10}`) → `createWorkOrder` → `runScheduler` →
  `advanceWorkOrder` → `coverageGridForOrder`.
- **Why:** `cells ≈ acres × 4046.86 / cellM²`. On the opening field `F-001` (40 acres,
  `src/farmbench/engine/scenario.ts:707–712`) `cellM:1` gives ≈161,874 cells (cap fires) while
  `cellM:5/10` give ≈6,475/1,619 cells (full mask). The agent's raster resolution alone flips the
  fallback, so the observed fallback is resolution-driven. `lat.md/scheduler.md#Coverage and zones`
  says the cap is "a risk control, not a semantic change" — true for acres/progress, false for map
  observability.
- **Evidence:** source-verified (`work-orders.ts:949–976,1292–1305`; `scenario.ts:707–712`;
  `registry-work-order-zones.ts:262–265`).
- **Fix:** if resolution-independence is the contract, derive the work-order mask grid at a fixed
  canonical `cellM` (or cap effective resolution by acres) so all `cellM` values on one field
  yield the same map state; otherwise publish `derivedCells` in `WorkOrderCoverageNote` and correct
  the "not by raster resolution" wording in `lat.md/scheduler.md`.

---

## F3 [Medium] One fallback note text labels four different causes as a cap breach

- **Where (file/symbol + live caller):**
  `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_FALLBACK_NOTE` (:909–910) and
  `#noteMaskFallback` (:917–923), called from `advanceWorkOrder` at :1276–1281 (mask/acres
  disagreement), :1283–1284 (run cap), :1298–1299 (unsupported resolution), :1301–1302 (cell cap).
  Live caller chain: `advanceWorkOrder` → `scheduler/index.ts:1124–1130` → `emit` effect
  `WORK_ORDER_MASK_FALLBACK` → `applyEffects` → `state.notices` → `get_notices` /
  `get_observation`.
- **Why:** every case emits the literal "mask cap exceeded; falling back to permille bands".
  Case 3 (`cellM:7`-style unsupported resolution) and case 4 (mask/acres quantization mismatch,
  where `maskDetail` may stay `'full'` and no cap is exceeded) are mislabeled. An agent cannot
  tell a cap fallback from a resolution/quantization warning using the note string; only the
  parenthesized reason suffix distinguishes them, and the typed `reason` lives on the order rather
  than the notice.
- **Evidence:** source-verified (note constant + four call sites + live note chain).
- **Fix:** add `MASK_FALLBACK_RUN_CAP`, `MASK_FALLBACK_CELL_CAP`,
  `MASK_FALLBACK_UNSUPPORTED_RESOLUTION` and a separate `MASK_ACRES_DISAGREEMENT` warning that does
  not claim a cap; add typed `reason`/`capValue` to the emitted notice payload; keep the old
  constant as a compatibility alias if needed.

---

## F4 [Medium] The fallback cause disappears from the primary status view after completion

- **Where (file/symbol + live caller):**
  `src/farmbench/engine/observe-views.ts#TERMINAL_WORK_ORDER_STATUSES` (:35–39, includes
  `'complete'`) filters orders at :4820–4822; `#workOrderCoverageSlice` (:2077–2082) attaches
  `coverageNote` only to surviving rows. Live caller chain: `get_observation` →
  `buildObservation` → `workOrderCoverageSlice` → `workOrderCoverageNote`
  (`work-orders.ts#workOrderCoverageNote`, :1426–1452). Raw fallback:
  `src/farmbench/tools/registry/observe.ts#get_work_orders` (:450–469) pages raw `state.workOrders`
  and `get_notices` (:490–495) exposes the notice.
- **Why:** `Stage 6` asks whether the agent can see that a fallback was cap-driven in the
  order/status view. While an order is active/queued it can (`reason`, `capValue`). Once complete,
  the main observation drops the row, so the typed cause is no longer in the primary view; the
  agent must fall back to raw work orders or parse notice text.
- **Evidence:** source-verified (`observe-views.ts:35–39,2077–2082,4820–4864`; `registry/observe.ts`).
- **Fix:** add a bounded terminal-order coverage receipt to `buildObservation` (e.g. keep the last
  `coverageNote` on a completion row) or attach typed `reason`/`capValue` to the completion notice.

---

## F5 [Low] Coverage cap/note symbols are not exported through the public API barrel

- **Where:** `src/farmbench/public/engine.ts` and `src/farmbench/api-manifest.json` list
  `advanceWorkOrder` (:271 / :264) but not `WORK_ORDER_MASK_RUN_CAP`,
  `WORK_ORDER_MASK_CELL_CAP`, `WORK_ORDER_MASK_FALLBACK_NOTE`, `MAX_COVERAGE_COLS` or
  `assertCoverageInvariants`; no `get_coverage_caps` tool is registered. The only agent-adjacent
  cap publication is the dashboard `coverageCaps` block
  (`src/_elysia/app/src/sessions/observation.ts:5205–5209`).
- **Why:** an agent cannot discover the caps before creating an order; it learns a `capValue` only
  after a fallback. The prior audit's Stage 1 claim of public-export discoverability was wrong.
- **Evidence:** source-verified (generated public barrel + manifest + registry).
- **Fix:** export the symbols through `public/engine.ts` and regenerate `api-manifest.json`, or add
  a read-only `get_coverage_contract` observe tool publishing caps, allowed `cellM`, run encoding
  and fallback precedence.

---

## F6 [Low] `coverageGridForOrder` returns a bare `null` with no reason for direct callers

- **Where:** `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder` (:930–978),
  `null` returns at :950, :951, :953, :958, :973, :976. Live caller is only
  `#advanceWorkOrder` (:1244–1247), which re-derives the reason at :1292–1304.
- **Why:** every direct caller other than `advanceWorkOrder` cannot distinguish cell cap from bad
  `cellM`, non-positive acres or bad geometry. There is no live direct caller in `engine/` or
  `tools/` today, so this is an API/ergonomics defect, not a current agent blocker.
- **Evidence:** source-verified (grep of callers + implementation).
- **Fix:** return `{ok:false, reason:'cell-cap'|'cell-m'|'geometry'|'acres'}` or export
  `coverageGridRefusalReason(order, geometry)`.

---

## F7 [Low] "Permille" bands are percent-scaled and the note carries no permille value

- **Where:** `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_FALLBACK_NOTE`
  (:909–910, says "permille"), `#permilleBandsForProgress` (:1127–1139, `c1 = round(pct)` in
  `0..100`), `COVERAGE_GRID_COLS = 100` (:1332).
- **Why:** per-mille means `0..1000`; the encoded fallback bands are `0..100`. The note also never
  states a numeric band — "state the permille deterministically" is only satisfied by reading
  `coverage.doneRuns` from the raw order.
- **Evidence:** source-verified (note constant + band builder + column constant).
- **Fix:** rename to "percent bands" (and update `lat.md/scheduler.md`) or rescale to `0..1000`,
  and include the per-zone band values in the fallback payload/note.

---

## F8 [Low] No live field-geometry/polygon mask path

- **Where:** `src/farmbench/engine/scheduler/work-orders.ts:1244–1247` uses
  `coverageGridForOrder(order)` (square synthesis); live caller `scheduler/index.ts:1120–1123`
  passes no `coverageOptions` or `persistCoverageDirtyChunks`. `lat.md/spatial-internals.md#Cell
  addressing and hashing` states the geometry/polygon flags have no live caller and no field
  boundary polygon producer exists on default paths.
- **Why:** encoded runs describe a synthesized square, not the real 200×809 m field geometry from
  `scenario.ts:707–712`; polygons and dirty-chunk persistence are unreachable from a live order.
- **Evidence:** source-verified (`work-orders.ts`, `scheduler/index.ts`, `scenario.ts`,
  `lat.md/spatial-internals.md`).
- **Fix:** pass `geometry` from `state.fields` and add an opt-in polygon producer/dirty-chunk
  persistence flag through the field-work tool and `coverageOptions`.

---

## F9 [Low] O(n²) overlap scan in the invariant check

- **Where:** `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` (:1507–1517),
  reached from `advanceWorkOrder` (:1186, :1327) and `invariants.ts#assertStateInvariants`
  (:178–187).
- **Why:** each run is compared with every earlier run, up to 512² checks per advance. Live masks
  have ≤2 runs (F1), so this is defensive cost rather than a current problem.
- **Evidence:** source-verified (loop body + callers).
- **Fix:** replace with a sorted row-interval sweep; the runs are already lexicographically ordered.

---

## Resolved since prior audit

The prior report in this folder is treated as a historical lead only.

- **Prior F1 (one note for four causes)** — **still open**, escalated with the complete cause list
  and the observation that case 4 is explicitly not a cap; now F3, plus a new naming defect F7.
- **Prior F2 (silent `null` from `coverageGridForOrder`)** — **still open** as F6, but its live
  blast radius is smaller than the prior report implied: the only live caller is `advanceWorkOrder`,
  which logs a reason and sets `maskDetail`.
- **Prior F3 (run-cap branch has no real execution test)** — **confirmed and escalated** to F1:
  the branch is not merely untested, it is structurally unreachable through the public tool path.
- **Prior F4 (no live geometry)** — **still open** as F8.
- **Prior F5 (O(n²) invariant scan)** — **still open** as F9, but practically inert because live
  run counts are ≤2.
- **Prior claim "fallback is resolution-independent"** — **corrected** by F2: the permille *band
  values* are resolution-free, but the cell-cap *trigger* is resolution-dependent.
- **Prior Stage 1 claim "constants discoverable via public exports"** — **corrected** by F5: they
  are absent from `public/engine.ts` and `api-manifest.json`.
- **Newly verified, not in the prior report:** `assertCoverageInvariants` is also wired into the
  state hub (`invariants.ts:178–187`) and the dashboard truth view
  (`_elysia/.../observation.ts:6047–6072`); the terminal-order observability gap is F4; and the
  fixed-seed dispatcher probe was explicitly skipped, so no runtime claim is made here.

## Verified working (no defect found)

- `WORK_ORDER_MASK_RUN_CAP` / `WORK_ORDER_MASK_CELL_CAP` / `WORK_ORDER_MASK_FALLBACK_NOTE` each
  have live callers: `advanceWorkOrder` → `scheduler/index.ts` note sink → `emit` effect →
  `state.notices` (F1/F2 trace). No named helper in `lat.md/scheduler.md` or
  `lat.md/spatial-internals.md` for this lens is published without a live caller:
  `coverageGridForOrder`, `rasterizeOrderCoverage`, `coverageColumnSlices`, `encodeMaskRuns`,
  `permilleBandsForProgress`, `assertCoverageInvariants`, `commitZone`,
  `workOrderCoverageNote`, `workOrderCoverageView`, `zoneFactor`, `applyProportionalFieldEffect`
  and `applyZoneCompletion` were each found with at least one live `engine/`, `tools/` or
  dashboard caller.
- `assertCoverageInvariants` holds on every advance, every zone-commit effect application and
  every validated commit; it checks sorted, non-overlapping, capped, acres-exact coverage.
- `doneAcres` stays acres-exact on both the cell-mask and permille paths; zone commits are
  idempotent via commit bits (`commitZone`, `applyZoneCompletion`).
- The fallback notice is a real state mutation (`emit` → `notices`), not a notice-only no-op, and
  the sealed order state records `maskDetail` and `reason`/`capValue`.
