# Verification

## Mode

Source-only audit. No app, dispatcher probe, test suite, check chain or live
model provider was run. Seed-dependent values (pool draws, quotes, temperatures)
were not computed because they require executing the seeded BLAKE2b RNG.

## Sources read

Design docs (`lat.md`): machinery-labor, scheduler, community-welfare,
events-markets, finance, finance-night, tool-catalog, simulation, scoring,
architecture, design-decisions, engine-support, tool-domains, tools,
tool-plumbing, invariants, state-model, state-seams, error-model, glossary and
the top-level README.

Source:
- `src/farmbench/engine/contractor-capacity.ts` (full)
- `src/farmbench/engine/commercial-helpers.ts` (full)
- `src/farmbench/engine/coop-system.ts` (booking settlement, 550-1282)
- `src/farmbench/engine/scheduler/capacity.ts` (capacity, phase, reserve,
  slots)
- `src/farmbench/engine/scheduler/index.ts` (capacity call sites)
- `src/farmbench/engine/reputation.ts` (1-260)
- `src/farmbench/engine/community.ts` (standing/adjustment)
- `src/farmbench/engine/equipment-acquisition.ts` (full)
- `src/farmbench/engine/crop-operations.ts` (`applySprayWorkOrder`,
  `applySprayWorkOrderCore`)
- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`
- `src/farmbench/engine/tile-drainage.ts` (tile cost)
- `src/farmbench/tools/registry/machinery.ts` (contractor views, status,
  cancellation)
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` (full)
- `src/farmbench/tools/registry/markets.ts#get_contractor_rate`
- `src/farmbench/tools/registry/community.ts#get_reputation`
- `src/farmbench/tools/registry/scheduler.ts#get_action_capacity`
- `src/farmbench/tools/registry-work-orders.ts` (activation, label gate,
  spray creation)
- `src/farmbench/tools/registry-work-order-planting.ts` (booking gate,
  activation)
- `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`
- `src/farmbench/tools/registry.ts#availableToolsForState`
- `src/farmbench/runner/dispatcher.ts` (available-tools helpers)
- `src/farmbench/engine/labour-management.ts#externalLaborAllowed`
- `src/farmbench/engine/observe-views.ts` (contractor observation block)
- `src/farmbench/engine/labor-system.ts` (Night contractor call site)

## What was verified vs not

| Claim | Status |
|---|---|
| Pool seeded per service, 0.85-1.15 band | Verified in source |
| Rate curve and 2.5x ceiling | Verified in source |
| Reputation factor 0.8 + score/250 | Verified in source |
| 25% cancellation term, both paths | Verified in source |
| Scheduler capacity excludes contractor crew-days | Verified in source |
| Truck slots from owned trucks only | Verified in source |
| Zero-machine plant dead end | Verified from code paths |
| Contractor spray bypasses label gates | Verified from code paths |
| Actual pool counts / quotes for seed 1 | Not computed (needs RNG run) |
| Season profitability | Not re-probed |

## Classification rules

- **Confirmed:** the exact code path exists and the described guard is absent
  or present as claimed.
- **Formula-derived:** a number computed by hand from published constants
  (labelled "not re-probed").
- **Not re-probed:** anything needing execution (RNG draws, full-season NAV).

Findings were ranked by reachability and consequence: a dead end in the core
season lifecycle or a compliance bypass is High; a guard that can be
oversubscribed or a price surface that disagrees is Medium; a bounded,
documented asymmetry or a catalog-dependent edge is Low.
