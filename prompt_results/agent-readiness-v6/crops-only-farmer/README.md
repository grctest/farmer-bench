# Strictly crops-only farmer

Narrow strategy: a strictly crops-only farmer who plants, tends, harvests, stores and sells
crops, and never buys livestock or uses animal/bee/orchard tools.

Fixed evidence setup: seed `1` (persona example), current ruleset (`standard`), opening
scenario "standard diversified farm", horizon 365 days. No dispatcher probe, harness run,
test suite or live model provider was used. Every claim is **source-verified**;
runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical result:** the crop loop is real and deeply wired. Crop work-order proposals (planting, spraying, fertilizing, lime, irrigation, harvest) persist orders, activation binds qualified machine/operator or queues with a reason, the scheduler advances coverage masks at Night, completion flows through `applyCropWorkOrderCompletion` into `harvestToInventory`, and grain storage checks bin capacity (`BIN_FULL` queues the order with the stand intact). Marketing settles through the same graded lot quote and the elevator ticket.
- **Economic result:** the committed `crops_only` reference driver ends a 365-day year near **0.35x opening NAV** (the acceptance band was rebaselined to a 0.3 floor), so the persona loses roughly two-thirds of NAV in the reference path. There is no fixed-seed crops-only margin proving profitability, and the precision/VRI path needs `realism_v1`.

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation |
| [stage-2-acquisition.md](stage-2-acquisition.md) | Acquisition |
| [stage-3-work-orders.md](stage-3-work-orders.md) | Work orders |
| [stage-4-tending.md](stage-4-tending.md) | Tending |
| [stage-5-harvest-storage.md](stage-5-harvest-storage.md) | Harvest and storage |
| [stage-6-marketing.md](stage-6-marketing.md) | Marketing |
| [stage-7-profit.md](stage-7-profit.md) | Profit |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | Evidence, limits and queries |

## Design references

- `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/scheduler.md`,
  `lat.md/nutrient-herd-detail.md`
- `lat.md/machinery-labor.md`, `lat.md/weather.md`, `lat.md/land-water.md`
- `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`
- The prompt names `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`,
  `lat.md/code-quality-improvements.md` and `lat.md/navigation.md`; they do not exist in
  this workspace.

## Finding counts

Critical 0 · High 2 · Medium 1 · Low 2
