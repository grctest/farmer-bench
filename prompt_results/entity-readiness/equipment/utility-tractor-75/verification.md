# Verification - The utility tractor (75 hp) (`utility_tractor_75`)

## Verdict

- **Overall: Partially functional.**
- **Technical support: partially functional.** The machinery tool surface, activation gate, wear/fuel tick, service/repair, lay-up and auction paths are registered once and wired into the engine and Night passes. Open defects: a dead `transport_machine` operation, a double fuel-expense leg, an auction/NAV basis split, a configure schema gap, two unregistered configure codes, and the switch/odometer calibration drift.
- **Economic result: not established; source arithmetic is negative for the used option.** No fixed-seed 365-day run was executed, so no profitability claim is made. The used unit mints NAV at 609,000c against a 1,470,000c price; the lease costs 756,000c for the year; the opening unit's NAV is 337,500c while its auction hammer is about 880,000c.

## Fixed configuration reasoned about

| Knob | Value |
|---|---|
| Seed | `ut75-audit-2026` (recorded for arithmetic; nothing executed) |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`), opening fleet includes `utility_tractor_75` at condition 65 / 3,200 h |
| Horizon | 365 days = 1,460 ticks; year-2 persistence reasoned from year-stamped fields |
| Probe | None; no runtime probe was authorised |

## Evidence classes

| Class | Meaning in this audit | Used |
|---|---|---|
| **source-verified** | Read directly from current `src/` code and shipped catalog JSON in this audit | Yes, for every material claim |
| **committed-artifact** | Read from committed tests/docs/reference artifacts, dated evidence only | Yes (tests cited for fuel legs, docs for design intent) |
| **runtime-probed** | Executed through the dispatcher or harness and observed | **No** |
| **historical** | Prior report/note claim, superseded where current source differs | Yes (UT-COLD-CAP, odometer-only-in-realism, lay-up request) |

## Method

1. Read the prompt file in full.
2. Read the design docs under `lat.md/` (all sections relevant to machinery, catalog, simulation, scheduler, weather, land/water, finance, finance-night, scoring, crop operations, tool catalog/domains/plumbing, tools, core primitives, state model, invariants, architecture, engine support, error model, design decisions, glossary, state seams, persistence, testing, crops, compliance, information/programs, livestock, flowers, community, nutrient detail, season workflows, runner internals, precision agronomy, spatial realism, environmental systems, enterprise economics, events/markets, marketing channels), `README.md` and `CHANGELOG.md` where relevant.
3. Re-derived current behaviour from source, starting at `TOOL_REGISTRY`/tool entry arrays and following handler → engine mutation → scheduler/Night caller → persisted state → observation → ledger/NAV → invariants.
4. Checked the catalog row and the starting-fleet wiring for `utility_tractor_75`.
5. Only then compared prior reports; stale claims were marked historical instead of re-used.

## Sources inspected (exact files/symbols)

- Catalog: `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#validateMachine`, `#EQUIPMENT_OPERATIONS`, `#MachineSchema`.
- Machinery engine: `src/farmbench/engine/machinery.ts` (wear, weather, fuel, grounding, service, breakdown, repair, auction, calibration, travel speed, cold exposure, odometer); `src/farmbench/engine/machinery-system.ts` (Night pass, lay-up, cold exposure, scheduled maintenance, repair completion, fuel delivery, lease repossession); `src/farmbench/engine/equipment-acquisition.ts`; `src/farmbench/engine/fuel-pricing.ts`; `src/farmbench/engine/calibration.ts`; `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`.
- Scheduler: `src/farmbench/engine/scheduler/index.ts`, `machine-capability.ts`, `capacity.ts`, `work-orders.ts`, `carry-over.ts`.
- Tools: `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `machinery-configure.ts`, `machinery/hire-contractor.ts`, `scheduler.ts`, `registry-work-orders.ts`, `registry-work-order-activation.ts`, `src/farmbench/tools/registry.ts`, `tool-codes.ts`, `input-schema-fallbacks.ts` + `.json`.
- Night/finance: `src/farmbench/engine/finance-system.ts`, `finance/obligations-night.ts#machineryLeaseNight`.
- Scoring/state: `src/farmbench/engine/scoring.ts`, `state/invariants.ts`, `state/invariants-extra.ts`, `tick.ts`, `facade.ts`, `scenario.ts`, `run-config.ts`.
- Docs: `lat.md/machinery-labor.md`, `catalog*.md`, `simulation.md`, `scheduler.md`, `weather.md`, `land-water.md`, `finance*.md`, `scoring.md`, `crop-operations.md`, `tool-*.md`, `tools.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `architecture.md`, `engine-support.md`, `error-model.md`, `design-decisions.md`, `glossary.md`, `state-seams.md`, `persistence.md`, `testing.md`, and the other domain pages read in the audit.
- Prior reports: only after the source pass, for finding ids and for marking stale claims (UT-USED-NAV, UT-COLD-CAP, UT-SPEED-SCOPE, UT-CAL-SCOPE).

## What was not done (and why)

- **No tests or check chain** (`bun test`, golden, `bun run check`) - explicitly forbidden by the operator.
- **No live model provider** - no API call was made.
- **No runtime probe** - none authorised. Therefore no stage claims a dispatcher path succeeds, no fixed-seed run outcome is asserted, and "repeatable and economical" is marked NOT VERIFIED wherever it depends on execution.
- **No source/test/catalog/config/`lat.md` modification** - this audit is read-only.

## Limits and confidence

- Arithmetic findings (used NAV, auction versus NAV, odometer interval, switch distance) are exact to the published constants and rounding; they are labelled source-verified, not observed.
- The fuel double-expense finding follows the ledger entry shapes; without a runtime probe it cannot show a resulting negative account balance, only that the same litre is expensed twice by construction.
- Catalog magnitudes for the tractor are `estimate`/`low` confidence (`provenance` in `equipment.json`), so the economic result is indicative rather than calibrated.
- Repeatability across a second season is reasoned from year-stamped persisted fields (`layUpYearIndex`, `layUpThroughYearIndex`, `coldExposureCount` reset, service clocks); it is not executed.
