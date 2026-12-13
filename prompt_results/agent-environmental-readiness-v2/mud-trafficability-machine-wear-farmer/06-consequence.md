# Stage 6 - Consequence

Question: do blocked or forced work cause actual breakdowns, delays and costs?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **Wear lowers condition and resale**, and resale is a NAV component (`src/farmbench/engine/machinery.ts:301-330`; `withRecomputedResale`).
- **Wear raises breakdown probability:** `breakdownHazard` rises as condition falls (`machinery.ts:342-352`), and the Night roll takes the machine out of service with a ready tick, parts status and workshop job (`machinery-system.ts:492-520`).
- **Blocks are delays with recorded reasons**, not silent drops: paused orders keep their reason and resume conditions (`scheduler/index.ts:634-645`).
- **Forced work is a priced choice:** extra wear 1.5x, extra fuel 0.1, plus the mud/frozen multipliers (`machinery.ts:190-201`).
- **Repair and downtime are real:** `repair_machine` with vendor/parts/downtime, and machine resale recomputed (`src/farmbench/tools/registry/machinery-repair.ts`).

## What is broken or missing

1. **Saturated ground is not a block**, so the "delay" half of the consequence never happens for the most common wet-soil case - only tax (`machinery-system.ts:300-310`) (MT-02).
2. **Costs can be posted for work the wear pass refuses** on the same tick (frozen pause after scheduler progress) (`scheduler/index.ts:2467-2500` vs `machinery-system.ts:331,539-547`) (MT-04).
3. **The breakdown roll does not distinguish weather-induced wear from ordinary wear** - no attribution on the breakdown record, though `mudWorkHours`/`weatherWearDeltaPct` are on the machine.
4. **No aggregate season cost view** of mud/frozen work (fuel + repairs + downtime) is published.

## Fixes

- Pause saturated orders and skip their cost posting.
- Attribute breakdown causes (condition, hours, terrain, cold) on the breakdown record.
- Add a per-year terrain-work summary (mud/frozen hours, extra wear, extra fuel, repairs) to the machinery observation.
