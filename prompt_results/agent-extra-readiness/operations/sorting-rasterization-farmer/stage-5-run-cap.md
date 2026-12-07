# Stage 5: Run cap

Does pushing encoded runs past `WORK_ORDER_MASK_RUN_CAP` (512) deliver `WORK_ORDER_MASK_FALLBACK_NOTE` to `onNote` and switch progress to permille bands?

**Verdict: Functional (source-verified); runtime behavior not re-probed.**

| Trace field | Evidence |
|---|---|
| Tool/schema | `WORK_ORDER_MASK_RUN_CAP = 512` (`work-orders.ts:877`), `WORK_ORDER_MASK_FALLBACK_NOTE` (`work-orders.ts:887-888`), `noteMaskFallback` (`work-orders.ts:895-901`) |
| Registration/availability | exported constants; note emitted only through caller sink |
| Handler | `encodeMaskRuns` (`work-orders.ts:1064-1095`); cap check (`work-orders.ts:1256-1262`) |
| Engine mutation | on overflow `doneRuns = permilleBandsForProgress(...)`; `doneAcres`/`zoneProgress`/`progressPct` are untouched |
| Scheduler/Night caller | `scheduler/index.ts:1038-1052` passes an `onNote` that pushes a `WORK_ORDER_MASK_FALLBACK` effect |
| Persisted state/invariants | fallback runs still satisfy `assertCoverageInvariants` (`work-orders.ts:1429-1433` checks only zone progress, runs validated by rectangle rules) |
| Observation/alert | effect stream carries the note; whether the agent sees it depends on effect→notice surfacing, not verified here |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_RUN_CAP` |
| Evidence class | source-verified |

The fallback is driven by the encoded-run count, not by `cellM` or raster resolution, exactly as the suspected seam states. The reason string includes the actual run count (`${encoded.length} runs over cap`), so the note distinguishes a cap fallback from a mask/acres disagreement (which uses a different reason at `work-orders.ts:1250-1255`). Acres-exact progress math is unchanged on both paths.

A fixed-seed probe crossing 512 runs was not run (no dispatcher probe authorized; bash not used), so "the note is actually delivered end-to-end" is source-verified only.
