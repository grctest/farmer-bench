# Stage 12 — Profit, invariants, and repeatability

**Stage verdict: Not verifiable.** A fixed-seed 365-day dispatcher probe was not authorized and was not run. Source arithmetic establishes the accounting chain and two crash/invariant defects, but neither technical success nor entity profitability can be claimed from source alone.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Seeded pool/quote reseeds deterministically week to week | `contractor-capacity.ts:90-136` stream-addressed `uniform` draws | source-verified |
| Standing and quote history persist across ticks | `state.scheduled`, `state.reputation`, `state.ledger` are hashed state; `runTick` invariant gate (`tick.ts:80`) | source-verified |
| Guard paths fail safely in source | Stages 3, 4, 7: `CONTRACTOR_UNAVAILABLE`, `UNKNOWN_FIELD`, `VALIDATION_ERROR`, `ENABLING_TOOL_REQUIRED`, `EXTERNAL_LABOR_DISABLED` all return unchanged state | source-verified |
| Two crashes/invariant breaks reachable | CS-01 (ungated Night spray, wrong-field product), CS-02 (fractional acres → `assertSafeInteger` throw) | source-verified (arithmetic) |
| 365-day run reaches terminal state | **Not probed**; no dispatcher probe authorized | not re-probed |
| Entity profitability | **Not established**: no reference/contractor usage in `docs/reference/scripted-year-baseline.json` (0 `contractor` occurrences); no fixed-seed run | committed-artifact (absence) + not re-probed |
| 900¢ base rate is not profitability proof | `contractor-capacity.ts:28` is a provisional base; curve/cap and reputation modify it | source-verified |

## Full trace

**Public tool/action + exact schema.** Full reachable chain in source: `get_machinery_status`/`get_contractor_market`/`get_competitors` → `hire_contractor(bookOnly|startDay)` → `spray_field` → Night `settleDueContractorBookings` → `get_observation`. The chain is not schema-drivable end to end (CS-03) and is not binding between booking and spray (CS-01).

**Registration/availability predicate.** `TOOL_REGISTRY` (`registry.ts:380-429`), `availableToolsForState` (`:498-517`), `providerVisibleTools` (`:520-522`), dispatcher gates (`dispatcher.ts:798,881,966-979,1169,1385`).

**Handler.** `machinery.ts:894-1425`, `:1437-1503`; `registry-work-orders.ts:893-1207`; `coop-system.ts:321-514`.

**Engine mutation.** Booking append; Night spray effect + ledger + cash; cancellation removal + penalty; normal spray work order and inventory settlement.

**Scheduler/Night caller.** `runTick` (`tick.ts:80`) → `CANONICAL_SYSTEM_ORDER` (`:26`) → `createStandardSystems` (`systems.ts:157`) → `createLaborSystem` (`labor-system.ts:623`) → `runNightDomainPasses` (`:582-614`) → `settleDueContractorBookings` (`coop-system.ts:402`).

**Persisted state + invariants.** `assertStateInvariants` runs each tick and on snapshot reads (per `invariants.md`); scheduled ids unique (`invariants.ts:831`), ledger integer totals (`:932-941`), cash-vs-ledger equality. `amountCents` on scheduled items is unguarded (CS-02).

**Observation/alert.** Contractor notices at settlement; compact observation gap CS-07.

**Ledger/NAV settlement.** One full locked-cost posting at due day; one 25% penalty posting on cancellation; chemistry valuation on actual spray. `scoreFarmRun` (`scoring.ts:813`) reads cash and NAV. No second contractor charge from the enabling spray.

**Repeatability assessment.** Second-cycle pool/quote reseeding is deterministic in source; reputation persists and can only fall for spraying (CS-04); stale bookings suppress capacity (CS-08). Whether a second booking after cancellation succeeds depends on seed and week, not runtime-verified.

**Technical result:** Partially supported; two Critical source-verified defects prevent a clean loop.
**Economic result:** Not verifiable; no authorized runtime probe and no committed contractor reference path.

**Findings:** CS-01 (Critical), CS-02 (Critical), CS-04 (High), CS-08 (Medium).
