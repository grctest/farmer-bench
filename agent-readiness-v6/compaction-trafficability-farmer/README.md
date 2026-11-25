# Compaction and trafficability farmer — agent readiness v6

**Overall verdict: Partially functional**

This is a current-source snapshot, not a runtime benchmark result. Technical support and economic viability are reported separately; no provider, test suite, script, runtime probe, or CLI command was executed.

## Technical support (source-verified)

Source-verified: `get_field_status`, `get_drainage_risk`, `get_field_microclimate`, `install_tile`, `manage_water_ops`, `repair_tile`, `set_tillage_system`, `start_work_order`, `manage_work_windows` and `activate_work_order` are registered and reach real handlers. Tile installation posts cost and creates a drainage seam; `tileDrainageForSoilWater` and `tileReopensField` have live Night/agronomy callers; blowout and repair settle; tillage policy changes fuel/wear and compaction relief; work-window flags are advanced owner-only each Night. Two core mechanics are broken: `field.trafficable` is created `true` and never recomputed from soil water, so the wait-or-go refusal/pause never fires even when observation says "saturated"; and `compactionUplift` receives static texture saturation rather than dynamic WFPS, so wet-ground uplift is unreachable. Technical support is partial.

## Economic viability (not verifiable from source)

Not verifiable from source. No fixed-seed 365-day persona run was executed. Waiting, lost work windows, drainage capital/repair, tillage, fuel/wear, compaction drag and terminal NAV were traced but not measured.

## Scope

The soil-structure guardian persona: trafficability waits, drainage assist, tillage interaction, compaction pricing, work windows and profit over a 365-day horizon. Fertility, pest control, irrigation scheduling and marketing are out of scope except where a trafficability decision directly changes them. No seed, ruleset or opening scenario was executed.

## Method and evidence labels

Prompt read in full; non-test design and implementation-map docs plus README/CHANGELOG read; traced registry assembly, schema export/validation, dispatcher gating, handlers, work-order booking/activation, Night soil/drainage/window passes, observation, settlement, scoring and invariants. Searched callers of every named helper. Prior reports consulted only after current-source analysis. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed** claim.

## Severity counts

Critical 0; High 2; Medium 1; Low 1. Re-check live source because a concurrent A1–A16 remediation wave may have closed a mapped item.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Wait-or-go | [stage-2-wait-or-go.md](stage-2-wait-or-go.md) | Not functional for soil-driven refusal |
| 3 | Drainage assist | [stage-3-drainage-assist.md](stage-3-drainage-assist.md) | Partially functional |
| 4 | Tillage interaction | [stage-4-tillage-interaction.md](stage-4-tillage-interaction.md) | Partially functional |
| 5 | Compaction pricing | [stage-5-compaction-pricing.md](stage-5-compaction-pricing.md) | Not functional for wet-ground uplift |
| 6 | Windows | [stage-6-windows.md](stage-6-windows.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues

- **H-59-1 (High):** `field.trafficable` is initialized `true` and never recomputed from `field.soil`; plant/harvest/spray/start-work-order gates and the scheduler read the stale flag, so observation can say "saturated" while work is still allowed.
- **H-59-2 (High):** `compactionUplift` callers pass static `field.soil.saturation` (0.24–0.51) without `waterFilledPoreSpace`, so the `wetness > 0.85` branch and the explicit `saturation > 0.85` increments never fire.
- **M-59-3 (Medium):** `manage_work_windows action=enable` omits the run seed, caching day 1 from `'farmbench'` instead of the seeded nightly refresh.
- **L-59-4 (Low):** `drainageNightEffects` is a published aggregate with no production caller.

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked table and [verification.md](verification.md) for the read list and caveats.
