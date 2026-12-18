# The potato harvester (2-row trailed) (`potato_harvester_2row`) — entity readiness audit

**Overall verdict: Partially functional.**
**Technical support: largely source-wired, with two material gaps (a lead guard that uses the planting window instead of the lifting window; bushel-only full-store preflight). Economic viability: not established (no runtime run; used purchase mints NAV ~59% below price).**

This is a **source-first, source-verified** audit of the current codebase at `/workspace/farmer-bench`. No tests, no fixed-seed dispatcher probe and no live model provider were run. Every dynamic claim is marked **not re-probed**; source-derived arithmetic is used only to establish defects and impossibilities, never to claim runtime success.

## Persona recorded for the (not re-probed) evaluation

| Field | Value |
|---|---|
| Fixed seed (proposed probe) | `farmbench-potato-harvester-2row-audit` (not executed) |
| Ruleset | `standard` (default; realism-only odometer seam is now unconditional in current source) |
| Opening scenario | Default opening farm: `row_crop_tractor_150` (150 hp) and `utility_tractor_75` present; `potato_harvester_2row` absent from `starting_fleet`; no employed worker with `equipment_training` by default |
| Horizon | 365 days, 4 phases/day, 1,460 ticks |
| Agent goal | Own/lease/hire-out one T2 potato lifter profitably; lift one potato field at best attainable grade; service, repair, lay up and resell |

The agent plans ≥35 days ahead, compares `6,800,000c` purchase and `153,000c`/month lease against a custom-hire quote, qualifies for T2, binds the 150 hp tractor plus operator, verifies `[potato]` at activation, watches stone/frost/trafficability, books a 2 ac/h pass, accepts the lot at the earned grade, services at 100 h/500 km, repairs, lays up for winter, and decides keep/relist/auction. Nothing outside the lift is in scope unless the lift depends on it.

## One machine

`potato_harvester_2row` — specialist T2 tractor-drawn lifter; sole capability `harvest`; crop scope `[potato]`; 150 hp required; 1.8 m; 2 ac/h; 35-day lead; catalog price triplet `6,800,000c / 3,570,000c / 153,000c`. Exactly one catalog row; no duplicate, alias or collapse into the generic combine or the beet lifter.

## Stage index (section 3 of the prompt)

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and discovery](01-identity-catalog-discovery.md) | Fully functional |
| 2 | [Acquisition: cash, lease, lead, custom hire, used](02-acquisition.md) | Partially functional |
| 3 | [Work enabled, crop scope and compatibility](03-work-enabled-compatibility.md) | Fully functional |
| 4 | [Best and worst field conditions](04-field-conditions.md) | Fully functional |
| 5 | [Settings and calibration](05-settings-calibration.md) | Partially functional |
| 6 | [Operation, capacity, buffers and refuel](06-operation-capacity-refuel.md) | Fully functional |
| 7 | [Wear, service and breakdown](07-wear-service-breakdown.md) | Fully functional |
| 8 | [Repair and parts](08-repair-parts.md) | Fully functional |
| 9 | [Winter lay-up and cold start](09-winter-layup-cold-start.md) | Fully functional |
| 10 | [Interaction with the crop and enterprise](10-enterprise-interaction.md) | Partially functional |
| 11 | [Resale, auction and NAV](11-resale-auction-nav.md) | Partially functional |
| 12 | [Failure modes and recovery](12-failure-modes-recovery.md) | Fully functional |
| 13 | [Profit, invariants and repeatability](13-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and "Resolved since prior audit".
- [verification.md](verification.md) — evidence classes, sources inspected, probes and limits.

## Finding counts

Critical 0 · High 0 · Medium 4 · Low 1. No runtime success is claimed anywhere in this pack.
