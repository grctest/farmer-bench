# Aquaculture / fish-pond farmer - agent-readiness audit

Entity: `prompts/scenario-prompts/14-aquaculture-fish-pond-farmer.md`.
Source audited: current `/workspace/farmer-bench/src/farmbench` (read-only).

## Fixed setup

| Item | Value |
| --- | --- |
| Seed | `1` (planned; no run executed) |
| Ruleset | `realism_v1` (`resolveRunConfig`) |
| Detail | `individual` livestock detail (`resolveLivestockDetail`) |
| Opening scenario | `standard` canonical opening (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 4 phases / 1,460 ticks |
| Season window | pond actions days 60-330 (`AQUACULTURE_SEASON_CHAIN`, `src/farmbench/engine/lifecycle-chains.ts:318-322`) |
| Evidence | source-only; runtime **not re-probed** |

## Verdicts

**Overall: Partially functional.**

- **Technical support: broad in source, runtime not re-probed.** Build,
  stock, care, Night grow-out, harvest order, harvest, sale and restock all
  have live handlers and engine callers. Three Medium defects remain:
  harvest-order completion can bypass the pond harvest, a C-grade lot has no
  lawful exit, and the fish sale is not lot-bound.
- **Economic result: not established.** No fixed-seed 365-day run was
  executed. Source-derived arithmetic says one stocked acre does not repay its
  400,000-cent pond capital in a single cycle; a second cycle inside the
  271-day season is required (see stage 7). Prices are provisional.

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | 1 Orientation |
| [stage-2-build.md](stage-2-build.md) | 2 Build |
| [stage-3-stocking-care.md](stage-3-stocking-care.md) | 3 Stocking and care |
| [stage-4-growth-window.md](stage-4-growth-window.md) | 4 Growth window |
| [stage-5-harvest.md](stage-5-harvest.md) | 5 Harvest |
| [stage-6-sale.md](stage-6-sale.md) | 6 Sale |
| [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | 7 Profit and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings |
| [verification.md](verification.md) | evidence and limits |

## Headline findings

- **AQ-01 (Medium)** - a fish harvest work order can be progressed to
  `complete` by the scheduler without harvesting the pond, while
  `harvest_fish_pond` requires an `active` order.
- **AQ-02 (Medium)** - a harvested grade-C fish lot is refused at the only
  outlet forever, with no disposal path and an enabling tool that cannot
  affect a harvested lot.
- **AQ-03 (Medium, preserves F14-04)** - `sell_fish` ignores `lotId`
  entirely; the sale is a FIFO quantity draw (each lot still prices on its own
  value and grade).
- **AQ-04 (Low)** - restocking leaves stale per-cycle pond fields, and the
  mass-mortality stamp has no reader despite its comment.
- **AQ-05 (Low)** - `harvestFishPond` completes the order without releasing
  its machine/operator bindings or stamping `lastMachineId`.
