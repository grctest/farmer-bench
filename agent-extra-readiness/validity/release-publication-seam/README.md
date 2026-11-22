# Release-publication-seam audit — index

**Lens:** a season report cannot be published without V1–V9 and with thin dominance evidence.
**Repo:** `/workspace/farmer-bench` · **Seed:** `1` · **Date:** 2026-11-22

## Verdict

The publication gate is **real but disconnected**. `validityReleaseReport` correctly refuses publication when V7 sees only 2 dominance seeds (observed CLI exit 1), but **no season-report or release path calls it**. The 365-day seed-1 report is written with zero gate/evidence fields, the release workflow is a permanent dry run with no validity step, and the season evidence collector defaults to `dominanceSeeds = 2` yet has no live callers and computes its own `pass` without V7's seed minimum. The seam is cosmetic at the point where publication actually happens.

## Stage documents (section 3 of the prompt)

| Stage | Document | Headline |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Docs promise evidence-carrying reports; agent sees no publication preconditions. |
| 2. Command exposure | [02-command-exposure.md](02-command-exposure.md) | 403 tools, zero publication tools; release commands are bun scripts, not CLI/tool routes. |
| 3. Report build | [03-report-build.md](03-report-build.md) | Leaderboard uses `isRankable` only; no validity/archive check in the ranked path. |
| 4. Evidence collection | [04-evidence-collection.md](04-evidence-collection.md) | `collectSeasonEvidence` defaults to 2 dominance seeds, omits V1–V9, and is uncalled. |
| 5. Report write | [05-report-write.md](05-report-write.md) | `writeSeasonReport` is a seed-disclosure check + file write; no gate recorded. |
| 6. Gate call check | [06-gate-call-check.md](06-gate-call-check.md) | `validityReleaseReport` is called only by `validity-gates` script and two unwired helpers. |
| 7. Dominance-seed probe | [07-dominance-seed-probe.md](07-dominance-seed-probe.md) | V7 blocks 2 seeds and passes 4 — when actually invoked. |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Seed-1 365-day year settles real NAV (1460 ticks, loss) but publishes ungated. |

## Supporting documents

- [probe-log.md](probe-log.md) — exact observed `--seed 1` probe output and reproduction commands.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol-level fixes; each cites a live-caller chain or a probe result.

## Evidence convention

Every finding cites either:
- a **caller chain** as `path#symbol:line → caller#symbol:line`, or
- a **probe** identifier (`P1`…`P6`, `R1`…`R2`, `S1`, `G1`) whose raw output is in [probe-log.md](probe-log.md).

Probes were executed against a faithful file-by-file copy of the repo source (the workspace 9p mount returned intermittent `EIO`, so reads were retried and the copy was run with Node 26 type-stripping plus a `bun:` compatibility shim). No results are fabricated; probe commands and raw output are preserved in the probe log.
