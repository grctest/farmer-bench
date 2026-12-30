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
