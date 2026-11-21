# Stage 3 — Annual care

## Intended behavior

`prune_perennial_block` and `thin_perennial_fruit` should be windowed, annual, paid actions; missing the window should be rejected with useful timing information, care alerts should surface overdue work, and skipped care should carry a quality penalty. `lat.md/crops#Orchard and perennial husbandry`: "pruneBlock and thinFruit are windowed, annual, paid actions" and `perennialBlockAlerts` "surfaces overdue care." `lat.md/simulation#Phase clock` and `lat.md/tool-domains#Result codes` govern phase gating and rejections.

## What works now

- `pruneBlock` (`src/farmbench/engine/perennial-blocks.ts:219-257`) and `thinFruit` (`:260-303`) enforce inclusive wrap-around windows via `inWindow` (`:139-142`), a once-per-`yearIndex` guard (`:234-236`, `:279-281`), a 0-100 `cropLoadPct` check (`:273-275`), and pre-posting cash checks (`:241-243`, `:286-289`). Both post a balanced `labor` debit / `cash` credit through `applyBlockWork` (`:305-339`).
- **FIXED since v2:** care failure data and alerts now disclose windows. `careWindowData` (`src/farmbench/tools/registry/perennial-blocks.ts:33-58`) returns `expectedWindow`, `windowOpen`, `nextOpenDay` on both success and rejection; `perennialBlockAlerts` (`:595-658`) emits `message` with `days X-Y` and `N day(s) late`, severity escalating with lateness (`late > 30`), `nextOpenDay`, `nextOpenYearIndex`, and `enablingTool`. Probes: day-10 prune `OK` with `expectedWindow {350,70}, windowOpen:true`; day-10 thin `PRECONDITION_FAILED` with `nextOpenDay:100`; second same-year prune `PRECONDITION_FAILED`; day-200 calls fail as documented.
- **FIXED since v2:** care on a field with no block returns `NO_PERENNIAL_BLOCK` (`:228,270`), registered in `src/farmbench/tools/tool-codes.ts:177,450`. Probe: `prune_perennial_block F-001` before establishment -> `NO_PERENNIAL_BLOCK`; a genuinely missing field -> `UNKNOWN_FIELD`.
- **FIXED since v2:** the skipped-care `×0.85` factor now reaches a real settlement path: `perennialBlockFactor` applies it (`:563`) and `harvestBlock` grades the lot with that factor (`:391-406`), so missed pruning lowers an actual fruit lot's grade and value when the block eventually bears.

## What is broken or missing now

- No functional break in current code. Care is exposed, reachable, and functional: paid, bounded, windowed, and with an in-season penalty on the eventual lot.
- The only scope limitation is inherited from S-01: because the persona's block never bears within 365 days, the skipped-care penalty never actually changes a lot inside the scored season. Over multi-year runs it does (probe: an engine-aged pruned block grades `US No. 1`, quality factor 0.9).
- Out-of-window rejections report the *next open day* but not a precise "next open year" when the window has fully closed; alerts do carry `nextOpenYearIndex` (`:637,652`), so the information exists on the read side.

## Exact fixes

1. (Info) No fix required for window enforcement, once-per-year bounds, cash checks, error codes, or alert disclosure; all are implemented and probe-verified.
2. (Low, optional) Include `nextOpenYearIndex` in the care *tool failure data* (`src/farmbench/tools/registry/perennial-blocks.ts:117-121,146-150`) so a rejection alone fully describes when care is possible; the alert already has it.
