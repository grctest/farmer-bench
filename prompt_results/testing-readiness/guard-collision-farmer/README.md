# Guard-collision farmer — testing readiness (re-run 2026-11-28)

**Re-run date:** 2026-11-28. **Seed convention:** `--seed 1`. No live model provider invoked; analysis only.

**Evidence legend:** `S` = source-verified; `R` = runtime-probed (Node 26 TS stripping); `A` = committed-artifact. Line numbers from the current tree.

**Docs read (non-test):** `lat.md/runner-internals.md#Guards, limits, and validation`, `lat.md/runner-internals.md#Failure classification`, `lat.md/tools.md#Dispatcher sessions`, `lat.md/error-model.md#Error taxonomy`, `lat.md/design-decisions.md#Evidence over claims`, plus the other non-test `lat.md/` docs and root `README.md`. Test/plans/deferred/cache docs excluded.

## Verdict summary

| Guard-collision path | Result | Evidence |
| --- | --- | --- |
| Simultaneous guards | GAP — first failing guard returns; no aggregate payload | `invoke-guards.ts:6-17`; `dispatcher.ts:933-1150` `S` — F-2 |
| Path parity | GAP — direct `UNKNOWN_TOOL` vs dispatcher `ROUND_BUDGET_EXHAUSTED` | `invoke-guards.ts:10-17` `S`,`R` — F-1 |
| No half-applied mutation | HELD — guards fire before handlers; batch rolls back | `dispatcher.ts:915+`; `session-snapshot.ts` `S` |
| Specific code | HELD — named canonical codes | `tool-codes.ts`; `dispatcher.ts` `S` |
| Session recoverability | HELD — locks clear next phase; reads/reflect stay available | `invoke-guards.ts:27-28`; `dispatcher.ts:985,1198` `S` |

**Bottom line:** one High path-parity divergence and two lower findings remain. Every rejection is atomic and specifically named. Ranked detail in `findings-and-fixes.md`.
