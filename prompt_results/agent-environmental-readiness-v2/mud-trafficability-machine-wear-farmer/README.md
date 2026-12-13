# Mud-trafficability machine-wear farmer - audit index

Lens: mud, frost and machine wear - when saturated or frozen soil blocks fieldwork, and whether pushing through wears machines down, over a 365-day season.

Prompt: `prompts/environmental-prompts/47-mud-trafficability-machine-wear-farmer.md`
Target: `prompt_results/agent-environmental-readiness-v2/mud-trafficability-machine-wear-farmer/`

## Overall verdict

**Real gates, inconsistent authorities.** `soilTrafficabilityReason` distinguishes `frozen` and `saturated` from live soil; agronomy refreshes a cached `field.trafficable`; the scheduler and several tools pause on that boolean; the machinery pass pauses frozen (not saturated) orders on live soil and applies 2.5x mud / 1.6x frozen / 4x cold wear plus a terrain fuel uplift. The gaps are that the scheduler reads the cache before agronomy refreshes it in the same tick, saturated ground is taxed but never paused, the wear pass's mud test uses a different soil metric than the trafficability gate, and cash wear posting disagrees with condition wear. The persona lens is a static compaction patch with an inert machine half - no 365-day mud run exists.

## Severity counts

Critical 0 - High 1 - Medium 5 - Low 2 (8 findings, see [findings-and-fixes.md](findings-and-fixes.md)).

## Evidence classes

- **source-verified**: read directly in `src/` or a committed artifact; exact file/symbol cited.
- **not re-probed**: no app run, dispatcher probe, test suite or model provider. Fixed setup if runtime were used: seed 1, current single ruleset, standard opening, 365 days.

## Index

- [01-orientation.md](01-orientation.md) - stage 1: soil moisture, frozen state and trafficability visible?
- [02-trafficability.md](02-trafficability.md) - stage 2: is the block real and reason-specific?
- [03-work-windows.md](03-work-windows.md) - stage 3: do fit conditions gate the window?
- [04-scheduling.md](04-scheduling.md) - stage 4: does the scheduler refuse or reschedule blocked work?
- [05-wear-fuel.md](05-wear-fuel.md) - stage 5: do muddy/frozen conditions add wear and fuel?
- [06-consequence.md](06-consequence.md) - stage 6: breakdowns, delays and costs.
- [07-profit.md](07-profit.md) - stage 7: does a fixed-seed year reward patience?
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings and exact fixes.
- [verification.md](verification.md) - method, what passed, what was not re-probed.

## Resolved / confirmed since the matching audit (re-verified in source)

- Harvest work windows close on trafficability and `workWindowOperationForOrder` routes every operation (`src/farmbench/engine/work-windows.ts:331-350`; `src/farmbench/tools/registry-work-orders.ts:653`).
- The frozen Night pause consults live soil (`src/farmbench/engine/machinery-system.ts:283-310`).
- Trafficability is reason-specific from live soil: `frozen` below 2 C, `saturated` at PAW fraction 0.85 or WFPS 0.75 (`src/farmbench/engine/soil.ts:402-410,464-474`).
- Weather-driven wear and fuel uplift are real: `weatherWearMultiplier` (2.5 mud / 1.6 frozen / override 1.5) and `terrainFuelUplift` (`src/farmbench/engine/machinery.ts:195-260`).

## Still open

- [MT-01] The scheduler gates on the cached `field.trafficable`, refreshed later in the same tick by agronomy.
- [MT-02] Saturated ground is never paused by the wear pass (frozen only).
- [MT-06] The persona profit lens is a static compaction patch; its machine-wear half is inert.
