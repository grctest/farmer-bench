# Stage 2 — Capital and setup — greenhouse farmer

**Verdict: Partially functional. Evidence: source-verified.**

`build_protected_structure` and `manage_greenhouse enable/climate` must create NAV-bearing records, enforce field eligibility/frost buffer, bill Night energy and recover from controller faults.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Exposed | `build_protected_structure`, `manage_greenhouse enable/climate/service` | `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`, `tools/registry/greenhouse.ts#greenhouseToolEntries` | source-verified |
| Engine | `engine/protected-cultivation.ts#buildProtectedStructure`, `#protectedYieldFactor`, `#frostBufferC` | structure ids, field bounds, capital/resale value | source-verified |
| Climate | `engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#setGreenhouseClimate` | vent/heat/closed modes; humidity drift | source-verified |
| Night | `#advanceGreenhouseNight` (`labor-system.ts:698`); `#advanceProtectedNight` (`automation.ts:636`, called by `scheduler/index.ts#runScheduler`) | both live, different owners (GRH-02) | source-verified |
| NAV | `engine/scoring-nav-helpers.ts`, `engine/scoring.ts#environmentalQualityBreakdown` | structure value, one signed bucket | source-verified |
| Invariant | `engine/state/invariants-extra.ts#assertGreenhouseState` | protected-field bounds | source-verified |

## Trace

- **Exposed / reachable:** structure/climate tools registered; field eligibility and duplicate-install rejection enforced.
- **Executed / effective:** frost buffer and quality effects reach agronomy (`agronomy.ts:1274,1349`); Night energy posted once per covered acre.
- **Observable / recoverable:** climate status and enabling tool published; faulted controller has `service` action.
- **Settled / durable:** structure value in NAV; invariants hold after Night/year boundary.
- **Repeatable:** second structure/climate cycle works.
- **Drift:** `advanceProtectedNight` is owned by `automation.ts#runNightAutomations` via the scheduler, not `labor-system.ts#createLaborSystem` as cited (GRH-02). Capability is live; only the citation is stale.

## What works
Both Night passes execute; frost/yield factors and energy are live.

## What is broken or missing
GRH-02 (Low) — stale symbol-owner citation; consolidate or update docs.

## How to fix
Consolidate both passes under `engine/labor-system.ts#runNightDomainPasses`, or update `lat.md/crop-operations.md` and stage docs to name `engine/automation.ts#runNightAutomations` as the `advanceProtectedNight` owner.
