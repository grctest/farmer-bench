# Multi-year continuity farmer (2–3 year horizon) — testing readiness (re-run)

**Re-run date:** 2026-11-28. **Seed convention:** `--seed 1`. No live model provider invoked.

**Evidence legend:** `S` = source-verified; `R` = runtime-probed (Node 26 TS stripping); `A` = committed-artifact. Current line numbers used.

**Docs read (non-test):** `lat.md/season-workflows.md`, `scheduler.md`, `crop-operations.md`, `crops.md`, `compliance-trade.md`, `land-water.md`, `machinery-labor.md`, `runner-scripts.md`, `persistence.md`, `provenance-integrity.md`; root `README.md`. `lat check` passes via node (`R`); no `bun` on PATH.

## Verdict summary

| Continuity area | Result | Evidence |
| --- | --- | --- |
| Clock / year rollover | HELD | `scripted.ts:233,424-433`; `calendar.ts#absoluteRunDay` `S` |
| Work-order carry-over | HELD | `carry-over.ts` constants + `autoResumeDecision` `S` |
| Stored quality | HELD (ordinal caveat) | `crop-quality.ts:1010` `S`,`R` |
| Perennials | HELD | `perennial-blocks.ts#perennialBlockFactor`/`#recordBlockYield` `S` |
| Certification / programs | HELD (hard-coded 365) | `certifications.ts:64,143` `S` |
| Leases / debt / upkeep / tax | HELD | `leases.ts`, `upkeep.ts`, `tax.ts` `S` |
| Persistence | HELD | `run-store.ts#openRunStore`, `archive.ts`, `validity/retention.ts` `S` |

**Top finding:** `weatherYear(seed)` is a single-year, year-index-free helper with **no call sites** in `src`; active multi-year weather is `weatherForRunDay` (`weather.ts:1586`) + `climateRegimeForYear` (`:837`). The prior fix suggestion naming `weatherForDay` was itself stale. Mixed day-ordinal conventions persist. Per-area evidence in `01-…07-…`; ranked fixes in `findings-and-fixes.md`.
