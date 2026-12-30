# Stage 4 — Dormant pruning and annual work

## Scope

Verify `pruneBlock` enforces the wrap-around dormant window 350–70 and the
once-per-season `lastPruneSeasonStartYear` guard, charges
`acres × pruneCostCentsPerAcre` through `applyBlockWork`, and that an unpruned
block suffers the `perennialBlockFactor × 0.85` penalty at harvest.

## Design intent (docs)

`lat.md/crops.md` L144–148: prune is windowed, annual, paid; `perennialBlockFactor`
applies pruning effects to quality.

## Trace

- **Tool:** `prune_perennial_block` (`registry/perennial-blocks.ts` L244–299),
  domain `field_work`, phase `M/A/E`; inline closed schema
  `fieldId|field_id` (+ `dry_run`); required alternatives in `REQUIRED_TOOL_ARGS`
  (`registry.ts` L609).
- **Window:** `pruneBlock` (`src/farmbench/engine/perennial-blocks.ts`
  L511–563) checks `inWindow(clock.day, 350, 70)`; `inWindow` (L350–352)
  returns `day >= 350 || day <= 70` for a wrap window.
- **Season identity:** `careSeasonStartYear(day, 350, 70, year)` (L360–368)
  returns `year` for day ≥ 350 and `year − 1` for day ≤ 70, so a day-355 and a
  following day-10 prune are the same season.
- **Guard:** `lastPruneSeasonStartYear(block, profile)` (L371–387) normalises
  legacy `lastPruneYearIndex`/`lastPruneDay`; equality with the current season
  returns `PRECONDITION_FAILED` (L520–526).
- **Cost/ledger:** `max(1, round(acres × 24_000))`; `INSUFFICIENT_FUNDS` if
  short; `applyBlockWork` (L611–645) writes `lastPruneYearIndex`,
  `lastPruneDay`, `lastPruneSeasonStartYear` and posts `labor`/`cash` once.
  It also clears persisted frost injury when present.
- **Harvest penalty:** `perennialBlockFactor` (L1474–1480) compares
  `lastPruneSeasonStartYear` to the harvest-day `careSeasonStartYear` and
  multiplies by `0.85` when they differ. This is consumed by `harvestBlock`
  via `perennialBlockFactor(field, clock, seed)` (L1008 and L1012) and by
  `agronomy.ts` L1880. A pure block therefore suffers the penalty in the
  harvest quantity and grade, not merely a notice.
- **Alert:** `perennialBlockAlerts` emits `perennial:prune:<fieldId>` with
  `enablingTool: 'prune_perennial_block'`, `expectedWindow {350, 70}`, and
  severity `high` when `daysPastWindow > 30` (L1872–1945).
- **Observation:** `perennialBlockView` exposes `pruneWindowOpen`,
  `pruneNextOpenDay`, `pruneNextOpenYearIndex`, `pruneDue`, and `nextTool`
  (prune first when due).

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| `prune_perennial_block` exposed once, M/A/E | registry L244–299, `registry.ts` L609 | source-verified |
| Wrap window 350–70 enforced | `perennial-blocks.ts` L350–352, L518–520 | source-verified |
| Wrap-safe season guard | L360–387, L520–526 | source-verified |
| Cost = acres × 24,000, posted once | L527–539, L611–645 | source-verified |
| Unpruned block gets ×0.85 at harvest | L1474–1480, L1008 | source-verified |
| Alert id/severity/enabling tool | L1897–1936 | source-verified |
| Observation fields and next tool | L1718–1774 | source-verified |

## Gate checklist

- Exposed: PASS.
- Reachable: PASS (phase M/A/E, window and cash gates only).
- Executed: PASS.
- Effective: PASS — persisted season stamp changes harvest factor.
- Observable: PASS.
- Recoverable: PASS — repeated/out-of-window prune returns
  `PRECONDITION_FAILED` without mutation.

## Outcome

**Functional**. No finding.

Evidence class: `source-verified`. Runtime: not re-probed.

