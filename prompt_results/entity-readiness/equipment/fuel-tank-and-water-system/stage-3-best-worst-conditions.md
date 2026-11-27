# Stage 3 — Best and worst conditions

**Entity:** `fuel_tank / water_system` · **Verdict: Mostly functional**

## Persona basis

Seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Claims are **source-verified** unless labelled `committed-artifact`. No dispatcher path was executed.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Public tool + exact schema | `refuel` (`tools/registry/machinery-logistics.ts:487`), `get_water_status` (`tools/registry/water.ts:103`), `manage_water_ops` (`tools/registry/water-operations.ts:33`), `sell_structure`/`repair_structure`; keys `litres`, `source`, `grade`, `machineId` in `input-schema-fallbacks.json#refuel` | source-verified |
| Handler | `tools/registry/machinery-logistics.ts:487-800` refuel handler with `nextMorning` (`:833,905,980`) and `applyRefuelPricing` (`:892`); `tools/registry/water-operations.ts:33+`; `tools/registry/water.ts:103+` | source-verified |
| Engine mutation | `engine/machinery.ts#dieselQuoteCentsPerL` (`:1152`), `#machineFuelBurnL` (`:1280`), `FUEL_TANK_RESERVE_L=5` (`:1121`), `#lowFuelReserveObservation` (`:1198`); `engine/fuel-pricing.ts:3-41`; `engine/livestock-reserves.ts#waterFreezeFraction` (`:100`); `engine/water-operations.ts#waterSystemStatus` (`:201`) | source-verified |
| Registration / availability | `tools/registry.ts#TOOL_REGISTRY` with `#providerVisibleTools` (`:736`), `#exportToolSchemas` (`:802`), `#availableToolsForState` (`:714`); one `name`/`action`/`domain`/`phase` per registered entry | source-verified |
| Availability predicate | phase `M/A/E`; active-domain gating via `engine/active-domains.ts`; opening state from `engine/scenario.ts#buildStartingState` | source-verified |
| Scheduler / Night caller | `engine/tick.ts#runTick` (`:80-103`); `engine/facade.ts`; Night systems under `engine/systems.ts` contract | source-verified |
| Persisted state + invariants | `engine/state/invariants.ts#assertStateInvariants` (`:104`), called from `tick.ts:103`, `facade.ts:185/245/307`, `scheduler/index.ts:1268` | source-verified |
| Observation / alert | `engine/observe.ts#buildObservation` (`:2280`) with `observe-views.ts#buildObservationContext`/`#buildObservationTail`; notices from `engine/observe-alerts.ts` | source-verified |
| Ledger / NAV settlement | `engine/ledger.ts#postLedgerEntry` (`:141`); `engine/scoring.ts#scoreFarmRun` (`:968`); NAV via `engine/state/nav.ts` | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Quote tiers live | `machinery.ts:1152` + `fuel-pricing.ts:3-41` | source-verified | Effective | PASS |
| Next-morning delivery queued | `machinery-logistics.ts:833,905,980` | source-verified | Executed | PASS |
| Freeze fraction from persisted weather | `livestock-reserves.ts:100` via `water-operations.ts:217` | source-verified | Effective | PASS |

## Gate summary
Exposed PASS · Reachable PASS · Executed PASS · Effective PASS · Observable PARTIAL · Settled PASS · Repeatable PARTIAL.

## Findings

- **FW-01 (Low)** — `scheduleFuelDelivery` is not a standalone symbol; delivery is inline in `refuel`. Exact fix and regression scenarios: `findings-and-fixes.md`.
- **FW-03 (Medium)** — Freeze refusal authority lives in `livestock-reserves.ts`, not `water-operations.ts`. Exact fix and regression scenarios: `findings-and-fixes.md`.

## Scope
Only this entity and the systems it directly depends on were examined. No source, test, catalog, config or `lat.md/` file was modified; no sibling audit folder was touched.
