# Findings and fixes - coverage-run-cap-fallback farmer

Ranked by severity. No runtime probe was run.

## F12-1 (Medium -> Low) - Fallback note omits the committed permille and is not persisted [corrected: the note is persisted as a notice]

- **Severity:** Low (was Medium)
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_FALLBACK_NOTE` (887-888), `#noteMaskFallback` (895-901), `#advanceWorkOrder` (1256-1271), `#workOrderCoverageView` (1360-1376); `src/farmbench/engine/scheduler/index.ts` (1038-1052).
- **Live-caller chain:** `runScheduler` -> `advanceWorkOrder(..., onNote)` -> `noteMaskFallback` -> `effects.push({ code:'WORK_ORDER_MASK_FALLBACK' })`.
- **Why:** The message is a fixed prefix plus `orderId` and a resolution-dependent reason (`N runs over cap` or `N cells over cap`); it never states the permille bands actually written. The note is transient (an effect), while the permille `doneRuns` persist on the order with no `fallback` flag, so an agent that misses the effect cannot tell a fallback happened or which cap caused it.
- **Exact fix:** In `advanceWorkOrder`, after choosing the fallback, record `fallback: { reason: 'run_cap' | 'cell_cap', runs: encoded.length, cells: grid.cells, permille: permilleBandsForProgress(zones, zoneProgress) }` on the coverage (or a bounded summary) and include `permille` in the note. Keep the existing prefix for compatibility.
- **Positive regression scenario:** an order crossing the run cap shows `doneRuns` equal to the permille bands and a persisted `fallback.reason = 'run_cap'` with the same bands.
- **Negative regression scenario:** an order under both caps has no `fallback` field and its mask runs are unchanged.
- **Correction (enhancement pass):** The "not persisted" half is wrong. The scheduler's `onNote` sink pushes an `emit` effect (`scheduler/index.ts:1038-1052`) and `applyEffects` persists it as a `NoticeState` in `state.notices` (`effects.ts:165-182`), which observation exposes along with `noticeCount`/`noticesDropped` (`observe.ts:3255-3257`). Severity is therefore Low: an agent can still learn a fallback happened and which cap fired from the notice text; the real gap is that the note never states the committed permille and there is no per-order `fallback` flag (`workOrderCoverageView`, `work-orders.ts:1360-1376`). The proposed fix is still valid for that half.
- Re-verified: note text at `work-orders.ts:900`; run-cap note `:1258`; cell-cap note `:1269`; no fallback field in the coverage view `:1360-1376` (source-verified).

## F12-2 - Stale doc: `MAX_COVERAGE_COLS` claimed as 100,000 and as a fallback trigger (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `lat.md/scheduler.md#Coverage and zones` (line 33) vs `src/farmbench/engine/scheduler/work-orders.ts#MAX_COVERAGE_COLS` (883-885), `#coverageGridForOrder` (956-957).
- **Why:** The doc says the grid returns null once "columns exceed `MAX_COVERAGE_COLS` = 100,000", but the constant is `Math.floor(Math.sqrt(100_000)) = 316` and `coverageGridForOrder` no longer checks columns at all - only `grid.cells > WORK_ORDER_MASK_CELL_CAP`. `lat.md/spatial-internals.md#Coverage masks` already says `MAX_COVERAGE_COLS` is legacy-tolerant.
- **Exact fix:** Rewrite the sentence to state that only the cell cap (100,000 cells) forces the fallback, and describe `MAX_COVERAGE_COLS` as a legacy permille-band reference (316), not a live bound.
- **Positive regression scenario:** a doc check (`lat check`) passes with the corrected sentence and the source constant.
- **Negative regression scenario:** the coverage fallback behavior is unchanged by the doc fix.
- Re-verified: `MAX_COVERAGE_COLS = Math.floor(Math.sqrt(WORK_ORDER_MASK_CELL_CAP))` = 316 (`work-orders.ts:883-885`); `coverageGridForOrder` checks only `grid.cells > WORK_ORDER_MASK_CELL_CAP` (`:957`); `lat.md/scheduler.md:33` still claims 100,000 columns (source-verified).

## F12-3 - `assertCoverageInvariants` bounds only `c1` by the cell cap (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` (1400-1413, bound at 1410).
- **Live-caller chain:** `advanceWorkOrder` (1165, 1292) and `engine/state/invariants.ts#assertStateInvariants` (165-174) -> dispatcher `VALIDATION_ERROR` on violation (`dispatcher.ts`, 1519-1534).
- **Why:** The check rejects `run.c1 > WORK_ORDER_MASK_CELL_CAP` but places no bound on `r0`, `r1` or `c0`. A malformed run such as `{ r0: 0, r1: 10^9, c0: 0, c1: 1 }` passes, contradicting the doc's claim that the cell cap bounds stored run coordinates.
- **Exact fix:** Reject when any of `r0`, `r1`, `c0`, `c1` exceeds `WORK_ORDER_MASK_CELL_CAP`, and require `r1 - r0` and `c1 - c0` to be finite positive integers.
- **Positive regression scenario:** a forged run with `r1 = WORK_ORDER_MASK_CELL_CAP + 1` throws and the tool returns `VALIDATION_ERROR`.
- **Negative regression scenario:** all legitimate mask and permille-band runs (including wide column coordinates up to the cap) still pass.
- Re-verified: the function starts at `work-orders.ts:1379`; the only cap bound is `run.c1 > WORK_ORDER_MASK_CELL_CAP` (`:1410`); `r0/r1/c0` are checked only for integrality, non-negativity and ordering (`:1401-1409`) (source-verified).

## F12-4 - Unsupported `cellM` falls back to permille silently for direct engine callers (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder` (930-931), `#advanceWorkOrder` (1263-1271).
- **Live-caller chain:** `advanceWorkOrder` -> `coverageGridForOrder(order)` returns null for `cellM` not in {1,5,10}; the else branch notes only when `cells > WORK_ORDER_MASK_CELL_CAP`, so a small order with `cellM = 2` silently uses permille bands.
- **Why:** The lens requires the fallback to be cap-driven, not resolution-driven. The public zone tool restricts `cellM` to 1/5/10 (`tools/registry-work-order-zones.ts`, 227), so this is not reachable through the public surface, but it is for direct engine/API callers.
- **Exact fix:** Emit a distinct note (e.g. `reason: 'unsupported cellM'`) when `coverageGridForOrder` returns null for a resolution reason, or reject unsupported `cellM` at order creation.
- **Positive regression scenario:** an order with `cellM = 2` emits a fallback note naming the resolution.
- **Negative regression scenario:** orders at 1/5/10 m are unaffected.
- Re-verified: `cellM !== 1 && cellM !== 5 && cellM !== 10` returns null (`work-orders.ts:930-931`); the no-grid branch notes only on the cell cap (`:1263-1271`); the public zone plan clamps `cellM` to `1 | 5 | 10` (`registry-work-order-zones.ts:257-259`) (source-verified).

## Enhancement pass summary

| Finding | Disposition | Evidence |
|---|---|---|
| F12-1 | Corrected (Medium -> Low) | note is persisted via `effects.ts:165-182` + `observe.ts:3255-3257`; remaining gap `work-orders.ts:900,1360-1376` (source-verified) |
| F12-2 | Confirmed | `work-orders.ts:883-885,957`; `lat.md/scheduler.md:33` (source-verified) |
| F12-3 | Confirmed | `work-orders.ts:1379-1413`, bound at `:1410` (source-verified) |
| F12-4 | Confirmed | `work-orders.ts:930-931,1263-1271`; `registry-work-order-zones.ts:257-259` (source-verified) |

Counts: 3 confirmed / 1 corrected / 0 invalidated / 0 new. All claims are source-verified;
runtime was not re-probed (no dispatcher probe authorized).
