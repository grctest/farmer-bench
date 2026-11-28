# Findings and fixes — Sorting and rasterization

Lens: deterministic order sorting, preemption, and the two coverage-mask caps work as documented and are observable to the agent. Re-verified against current `src/` this run; stale content replaced and runtime probes re-executed with bun.

## Severity summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| SR-01 | High | 512-run fallback effectively unreachable under realistic uniform zone progress | OPEN — runtime-probed + source-verified |
| SR-02 | Medium | Mask-cap fallback note is live but only indirectly visible to the agent | OPEN — source-verified |
| SR-05 | Low | `assertCoverageInvariants` has a dead `prevR1` row-overlap guard | OPEN — source-verified |
| SR-03 | Low | Stale premise: sort tie-break is "created tick then id" | RESOLVED — source-verified (claim corrected) |
| SR-04 | Low | Stale premise: preempted order is paused | RESOLVED — source-verified (claim corrected) |

**Open findings: 3 (1 High, 1 Medium, 1 Low). Two stale premises resolved.**

## Detail

### SR-01 — 512-run fallback effectively unreachable (High; runtime-probed + source-verified)

- `src/farmbench/engine/scheduler/work-orders.ts:764,768-769,1025-1026` publishes `WORK_ORDER_MASK_RUN_CAP = 512` and the fallback note.
- `encodeMaskRuns:872-903` merges vertically adjacent rows with identical spans.
- **runtime-probed** — 12 uniform-progress zones on a 128×128 / 16,384-cell grid produced 12 runs (no note); a pathological alternating-column pattern produced 7,297 runs (>512). The cap mechanism works but normal uniform zone progress never approaches 512 before the 100,000-cell cap binds.
- **Impact** — the documented permille fallback is dead in practice; only the cell-cap fallback is normally seen. Progress math stays acres-exact.
- **Fix** — lower the run cap to a reachable value (e.g. 64) or stop merging row spans; add a regression probe crossing 512 under realistic progress and asserting the note.

### SR-02 — Cap note only indirectly visible (Medium; source-verified)

- `src/farmbench/engine/scheduler/index.ts:951-966` routes the note into `effects` as `WORK_ORDER_MASK_FALLBACK`; `src/farmbench/engine/observe.ts` does not project `coverage.doneRuns`/mode, and `get_work_orders` returns raw rows.
- **Fix** — project bounded `coverageMode` and fallback reason into `WorkOrderObservation` and the notice stream.

### SR-05 — Dead `prevR1` guard (Low; source-verified)

- `src/farmbench/engine/scheduler/work-orders.ts:1162,1187-1190` tracks `prevR1` then discards it with `void prevR1`; `r1` is not bounded like `c1` (1174).
- **Fix** — remove the dead guard or implement the multi-row overlap check and bound `r1`.

### SR-03 — Stale tie-break premise resolved (Low)

- `compareWorkOrderUrgency:1216-1232` uses priority desc → `dueDay` asc → `createdTick` asc → id, plus enterprise interleaving in `sortWorkOrders`. The prompt's "created tick then id" is incomplete, not a defect.

### SR-04 — Stale preemption status premise resolved (Low)

- `preemptForHigherPriority:1327-1360` returns `queued`+`stale` with the machine released; the prompt's "paused" status is stale.

## Now-fixed items (previous claims that no longer hold)

- " No runtime probe was executed for the run cap " — **resolved**: bun v1.4.5 probes now distinguish realistic (12 runs) from pathological (7,297 runs) patterns.
- SR-03/SR-04 premises corrected as above. No source fix was observed for SR-01/SR-02/SR-05; all remain open.

## Verification method

- **source-verified** — direct reads of cited symbols and live-caller chains in the current checkout.
- **runtime-probed** — bun v1.4.5 deterministic probes of `gridGeometryFor`, `rasterizeOrderCoverage`, `encodeMaskRuns`; no live model provider invoked.
