# Findings and fixes

Ranked by severity. Evidence is from `lat.md`, source inspection, and the seed-1 local dispatcher probe (`probes/probe-parts-on-paper.seed1.ts` / `.out`).

## F1 — `dueWindowOpen` is dead code; preventive work can be deferred and accrued at any time (High)

- **Evidence:** `src/farmbench/engine/upkeep.ts#dueWindowOpen` has no caller in `src/farmbench` outside its public re-exports. `defer_upkeep` (`src/farmbench/tools/registry/finance.ts`, order 25) creates `status: 'deferred'` with `deferredFromDay: state.clock.day` without checking the window. `upkeepDebtByCategory` and `upkeepTimeWeightedDebtPoints` ignore the window.
- **Runtime:** item `{dueStartDay: 200, dueEndDay: 220}` on day 1 — `dueWindowOpen(item, 1) === false`, yet `defer_upkeep` returns `OK`, `v6.upkeep.debtPoints: 10`, `nextAccrualCents: 143`; `complete_upkeep` also succeeds.
- **Why it matters:** the prompt's "due window must gate preventive work" check fails; out-of-window work is an anytime claim.
- **Exact fix:**
  - In `src/farmbench/tools/registry/finance.ts`, `defer_upkeep` existing-item branch and new-item branch: before `deferUpkeepItem`, reject with a registered code when `!dueWindowOpen(item, state.clock.day)` (for new items, set `status: 'due'` unless the day is inside the window and allow `defer` only inside it).
  - In `src/farmbench/engine/upkeep.ts#upkeepTimeWeightedDebtPoints` (and `upkeepDebtByCategory` consumers): skip `dueWindowOpen(item, currentDay)` items, matching the docs ("items still inside their due window accrue nothing").
  - Add a regression test in `tests/unit/engine/upkeep.test.ts` asserting no accrual while `dueWindowOpen` is true and rejection of out-of-window deferral.

## F2 — `assetDebtHaircutPct` never haircuts asset value or NAV (High)

- **Evidence:** `src/farmbench/engine/upkeep.ts#assetDebtHaircutPct` is only read by `src/farmbench/engine/observe.ts:340`; `src/farmbench/engine/scoring.ts#collectRawSums` sums `machine.resaleValueCents` with no upkeep factor, and `scoreFarmRun`/`computeNav` never apply the haircut. The `get_upkeep` tool output omits `assetHaircutPct`.
- **Runtime:** after deferring a 25-point item, `v6.upkeep.assetHaircutPct` = 0.025 and the machinery bucket stays at 5,130,000c with every machine's `resaleValueCents` unchanged; holding NAV is unchanged (`22,137,700c`).
- **Why it matters:** the documented "haircuts asset value by up to 30%" and the prompt's requirement do not execute; only an observation number moves.
- **Exact fix:**
  - In `src/farmbench/engine/scoring.ts#collectRawSums`, scale the machinery bucket (and the relevant structures/land buckets) by `1 - assetDebtHaircutPct(debtPointsForBucket)` from `upkeepDebtByCategory(state.upkeep?.items ?? [])`; keep the machinery `NAV_BUCKET_BASES` label unchanged.
  - Ensure only one bucket receives each debt; do not double-haircut an asset that also carries a condition write-down.
  - Surface `assetHaircutPct` in `get_upkeep` (`src/farmbench/tools/registry/finance.ts` order 26) so the agent can see the charged haircut.
  - Add an engine test proving NAV drops by the haircut while a deferred item is outstanding and recovers when `complete_upkeep` runs.

## F3 — `JOB_ALREADY_OPEN` is an unregistered tool result code (Medium)

- **Evidence:** `src/farmbench/engine/shop.ts:327` returns `{ ok: false, state, code: 'JOB_ALREADY_OPEN' }`. `src/farmbench/tools/tool-codes.ts` `TOOL_RESULT_CODE_LITERALS` / `CANONICAL_TOOL_ERROR_CODES` do not include it.
- **Runtime:** a second `manage_shop open` for the same machine returned `status: "error"`, `code: "HARNESS_ERROR"`, message `tool manage_shop returned unregistered result code JOB_ALREADY_OPEN`.
- **Why it matters:** a normal agent retry is scored as a harness fault (and counts toward the dispatcher failure lock) instead of a clean rejection.
- **Exact fix:** add `'JOB_ALREADY_OPEN'` to `TOOL_RESULT_CODE_LITERALS` in `src/farmbench/tools/tool-codes.ts` (and, if a canonical branch is desired, map it in `toolStatusForCode`); or change the return in `shop.ts:327` to the registered `PRECONDITION_FAILED`. Add a dispatcher regression test asserting a clean rejection.

## F4 — Reordered parts bypass the lead time (Medium)

- **Evidence:** `src/farmbench/engine/shop.ts#orderParts` merges into an existing line and keeps `arrivesDay: line.arrivesDay ?? arrival.day` (line 215). Arrivals are never cleared, and `onHandParts` returns the whole line quantity once `arrivesDay` is in the past.
- **Runtime:** `order` oil_filter ×1 on day 1 → arrives day 3; on day 3, `order` ×5 reuses `arrivesDay: 3` and `onHandParts` immediately reports 6.
- **Why it matters:** after a single lead-time wait, unlimited parts can be bought with zero lead time, defeating the parts-on-paper maintenance reality.
- **Exact fix:** in `orderParts`, when the existing line is already arrived (`arrivalOrdinal <= now`), split or replace it so the new quantity carries a fresh `arrival` day; if two batches are in flight, store the latest arrival (or an ordered batch list) so `onHandParts` only counts the delivered tranche. Never keep a past `arrivesDay` for newly ordered quantity.

## F5 — `manage_shop` does not expose `express` or explicit `kind` (Low)

- **Evidence:** `src/farmbench/tools/registry/shop.ts#shopToolEntries` `open` calls `openRepairJob(state, machineId, partId, state.clock)` with no `express`/`kind`; the engine and docs (`lat.md/machinery-labor.md#Shop, parts and preventive maintenance`: "peak season and express both matter") support both.
- **Exact fix:** read optional `express` (boolean) and `kind` (`repair` | `service`) from the tool args and pass them to `openRepairJob`.

## F6 — `partsStatus: "ordered"` is unreachable in `openRepairJob` (Low)

- **Evidence:** the on-hand gate precedes the assignment and rejects `< 1`, so `partsInStock` is always true at `shop.ts:411`; the `'ordered'` branch and `repairPartsDelayDays` non-zero path are unreachable through `openRepairJob`.
- **Assessment:** not a safety hole (ordered parts correctly fail), but dead state/pricing. Remove the dead branch or centralise the parts gate with the priced refusal so the documentation and code agree.

## Notes (no defect found)

- Parts gate holds: `INSUFFICIENT_INVENTORY` on open without parts and while in transit; `onHandParts` excludes in-transit arrivals.
- Fixed-basis quote holds: quote = `fullConditionValueCents × gain/100`; a low book value cannot compound NAV (quote 1,381,818c vs NAV gain 155,455c).
- Single posting holds: one `repair_machine`-style posting per job; completion posts nothing; duplicate completion is `ALREADY_CONTAINED`.
- Condition-scaled NAV holds: `scoreFarmRun` → `computeNav` prices machinery from `machine.resaleValueCents`, and `withRecomputedResale` keeps that basis consistent.

## Implementation status (2026-12-31)

All six findings are fixed in the tree and verified with targeted tests plus a fresh fixed-seed probe (`probes/probe-parts-on-paper.fixed.seed1.ts` / `.out`).

### F1 — `dueWindowOpen` gates preventive work (High) — **Implemented and verified**

- **Files / symbols:**
  - `src/farmbench/engine/upkeep.ts#deferUpkeepItem` — rejects deferral outside the due window (`RangeError`).
  - `src/farmbench/engine/upkeep.ts#upkeepDebtByCategory` — optional `currentDay` param; deferred items whose due window still covers that day are excluded from accrual.
  - `src/farmbench/engine/upkeep.ts#upkeepTimeWeightedDebtPoints` — skips items whose due window is still open.
  - `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual` — passes `clock.day` so in-window items do not accrue.
  - `src/farmbench/engine/observe.ts` — `nextAccrualCents` is computed from accruable (out-of-window) points.
  - `src/farmbench/tools/registry/finance.ts` — `defer_upkeep` existing-item and new-item branches return the registered `DUE_WINDOW_CLOSED` code when the day is outside the item's window (never creates/defers the item out of order).
  - `src/farmbench/tools/tool-codes.ts` — `'DUE_WINDOW_CLOSED'` added to `TOOL_RESULT_CODE_LITERALS` and `CANONICAL_TOOL_ERROR_CODES`.
- **Tests:** `tests/unit/engine/upkeep.test.ts` — `defer_upkeep refuses work outside its due window`, `deferred upkeep accrues nothing while its due window is open`.
- **Probe:** `probes/probe-parts-on-paper.fixed.seed1.ts` stage 2 — out-of-window new item (`dueStartDay: 200`) is refused with `DUE_WINDOW_CLOSED`; in-window item (`dueStartDay: 1, dueEndDay: 1`) is accepted and accrues only after the window closes (`accrualPostingCount: 1`).
- **Intentional behavior change:** `defer_upkeep` can no longer pre-book a future-window item as deferred. To book a future item, the item must be created/held as `due` outside its window and only deferred while the window is open; an attempt to defer it outside the window is now a clean `DUE_WINDOW_CLOSED` rejection instead of an accepted anytime claim.

### F2 — `assetDebtHaircutPct` reaches NAV (High) — **Implemented and verified**

- **Files / symbols:**
  - `src/farmbench/engine/scoring.ts#collectRawSums` — machinery and structures buckets (including flower structures) are multiplied by `1 - assetDebtHaircutPct(deferredUpkeepPoints)` before NAV assembly, from `upkeepDebtByCategory(state.upkeep?.items ?? [])`.
  - `src/farmbench/engine/scoring.ts#SCORING_POLICY_VERSION` — bumped to `farmbench-scoring-v6` (sealed v5 scores are not comparable).
  - `src/farmbench/tools/registry/finance.ts` (`get_upkeep`, order 26) — output now includes `debtPoints` and `assetHaircutPct`.
- **Tests:** `tests/unit/engine/scoring-asset-haircut.test.ts` — machinery and structures buckets drop by the published haircut; `get_upkeep` discloses `assetHaircutPct`; `complete_upkeep` restores the clean asset base.
- **Probe:** `probes/probe-parts-on-paper.fixed.seed1.ts` stage 2 — deferring a 25-point machinery item moves NAV from 22,151,886c to 21,782,582c (delta -369,304c), machinery 5,130,000c → 5,001,750c, structures 9,659,882c → 9,418,385c; `get_upkeep` returns `debtPoints: 25`, `assetHaircutPct: 0.025`.
- **Intentional behavior change:** deferred-upkeep debt now lowers reported holding NAV while outstanding and recovers on completion; the haircut is capped at 30% and only touches machinery/structures (not land, livestock, inventory, cash).

### F3 — `JOB_ALREADY_OPEN` is a registered result code (Medium) — **Implemented and verified**

- **Files / symbols:** `src/farmbench/tools/tool-codes.ts` — `'JOB_ALREADY_OPEN'` added to `TOOL_RESULT_CODE_LITERALS` and `CANONICAL_TOOL_ERROR_CODES`; `src/farmbench/engine/shop.ts#openRepairJob` now also guards a machine that is already `outOfService` and any uncompleted job for the same machine before returning `JOB_ALREADY_OPEN`.
- **Tests:** `tests/unit/engine/shop.test.ts` — `a repeated open is a clean registered rejection at the dispatcher` (status `rejected`, not `HARNESS_ERROR`).
- **Probe:** stage 1 `secondOpen` → `{ ok: false, status: "rejected", code: "JOB_ALREADY_OPEN" }` with cash unchanged.
- **Intentional behavior change:** a duplicate open is a clean domain rejection that does not count toward the dispatcher failure lock.

### F4 — Reordered parts respect lead time (Medium) — **Implemented and verified**

- **Files / symbols:**
  - `src/farmbench/engine/shop.ts#PartsLine` — new optional `deliveredQuantity`.
  - `src/farmbench/engine/shop.ts#orderParts` — a reorder no longer inherits a past `arrivesDay`; the line is restamped with a fresh arrival day and `deliveredQuantity` records the already-delivered stock.
  - `src/farmbench/engine/shop.ts#onHandParts` — while a batch is in transit, returns `deliveredQuantity` (the delivered tranche only).
  - `src/farmbench/engine/shop.ts#openRepairJob` — consuming a part decrements `deliveredQuantity` alongside `quantity`.
  - `src/farmbench/engine/state/invariants-extra.ts#assertShopState` — validates `deliveredQuantity` (integer, `0 <= q <= quantity`).
- **Tests:** `tests/unit/engine/shop.test.ts` — `reordering an arrived part keeps delivered stock and waits the lead time`.
- **Probe:** stage 1 — after ordering 2 (arrived day 3) and opening one job, reordering 5 on day 3 leaves `lineAfterReorder: { quantity: 6, arrivesDay: 5, deliveredQuantity: 1 }` and `onHandAfterReorder: 1` (was previously `arrivesDay: 3` and 6 on hand immediately).
- **Intentional behavior change:** delivered stock stays on hand across a reorder, while the newly ordered quantity waits the full `SHOP_PARTS[partId].leadDays`.

### F5 — `manage_shop` exposes `express` and `kind` (Low) — **Implemented and verified**

- **Files / symbols:** `src/farmbench/tools/registry/shop.ts#shopToolEntries` (`open`) — reads optional `kind` (`repair` | `service`, validated with `VALIDATION_ERROR`) and `express` (boolean) and passes both to `openRepairJob`; `src/farmbench/tools/input-schema-fallbacks.ts` — schema now publishes `express`, `kind`, `partId`, `machineId`, `jobId`.
- **Tests:** `tests/unit/engine/shop.test.ts` — `manage_shop open honours express and explicit service kind`.
- **Intentional behavior change:** an agent can request express service (higher quote, shorter downtime) and an explicit `service` kind (which resets service clocks on completion).

### F6 — `partsStatus: "ordered"` dead branch removed (Low) — **Implemented and verified**

- **Files / symbols:** `src/farmbench/engine/shop.ts#openRepairJob` — after the `onHandParts < 1` gate the status is written as `'in_stock'` directly; the unreachable `'ordered'` branch and non-zero `repairPartsDelayDays` path are gone.
- **Tests:** covered by `tests/unit/engine/shop.test.ts` (`repair jobs need parts and bay capacity`).
- **Intentional behavior change:** none — the ordered-parts path is still refused with `INSUFFICIENT_INVENTORY`; only unreachable dead state was removed.

## Verification commands (this pass)

- `bun test tests/unit/engine/upkeep.test.ts` — 7 pass, 0 fail.
- `bun test tests/unit/engine/scoring-asset-haircut.test.ts` — 2 pass, 0 fail.
- `bun test tests/unit/engine/shop.test.ts` — 7 pass, 0 fail.
- `bun prompt_results/testing-readiness/parts-on-paper-repair-farmer/probes/probe-parts-on-paper.fixed.seed1.ts` — exit 0; output matches the stored `.out`.
- `bunx tsc --noEmit -p tsconfig.parts-check.json` — exit 0 (scoped: engine/shop.ts, engine/upkeep.ts, engine/finance-upkeep.ts, engine/observe.ts, state/invariants-extra.ts, tools/registry/shop.ts, tools/registry/finance.ts, tools/input-schema-fallbacks.ts, tools/tool-codes.ts and the three test files).
- `bunx biome check <13 touched files>` — exit 0; 5 pre-existing `noShadow` warnings, none on changed lines.
- `lat.md` unchanged: `lat.md/machinery-labor.md` already states the due-window gate and the up-to-30% asset haircut, and the implementation now matches it.

## Artifacts left stale (not regenerated, per scope)

- `docs/reference/tools/*.json` (generated by `scripts/docs_tools.ts`) — the `manage_shop` `inputSchema` there predates this pass (still omits `partId`/`machineId`/`jobId`/`express`/`kind`). Refresh with `bun run docs:tools` when convenient.
- `docs/reference/scripted-year-baseline.json` / sealed golden scores — `SCORING_POLICY_VERSION` advanced to `farmbench-scoring-v6`; sealed v5 scores are intentionally not comparable when deferred upkeep is present.
- `src/farmbench/api-manifest.json` (if export surface changed) — not regenerated per instructions.

### Adjacent stale assertion updated

- `tests/unit/engine/chunk-t8-upkeep.test.ts` had an exact-shape `get_upkeep` assertion that rejected the new additive `debtPoints`/`assetHaircutPct` fields; updated to `toMatchObject` with zero-debt expectations so it verifies the reserve proxy while allowing the additive observer fields.
- One unrelated pre-existing failure in that file (`realism Night with deferred debt posts the daily accrual + notice`, because the Night accrual is no longer realism-gated in the tree) was left untouched.
