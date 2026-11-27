# Stage 12 — Profit, invariants and repeatability

Stage verdict: **Not verifiable** for economic viability; **source-only technical result: Partially functional** (the code paths exist, but critical guard paths are missing and no fixed-seed dispatcher probe was authorized).

Persona: fixed seed `farmbench` fallback, `standard`, opening farm with a conventional field and cash, 365-day horizon. Dispatcher probes **not authorized**; no `bun test`, no full check chain, no live provider. Runtime **not re-probed**; all claims below are `source-verified` or `committed-artifact`.

## Evidence matrix

| Material claim | Exact source symbol (file:line) | Evidence class |
|---|---|---|
| Pool reseeds from seed+week via stream `contractors` | `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays` :90-107; `src/farmbench/core/rng.ts#rngPhaseCoordinate#uniform` | source-verified |
| Booked share reseeds each week; same seed reproduces quotes | `contractor-capacity.ts#contractorBookedShare` :115-136 | source-verified |
| Standing persists and feeds next quote | `src/farmbench/engine/reputation.ts#adjustReputation` :119-151; `machinery.ts#contractorContext` :120-130 | source-verified |
| Till effect persists on `field.lastTillageYearIndex`/`lastTillageDay`, residue, compaction across ticks | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` :1121-1180 | source-verified |
| Ledger and cash survive tick/year boundary | `src/farmbench/engine/tick.ts#runTick` :80-105; `src/farmbench/engine/state/invariants.ts` :699, :967-968 | source-verified |
| Invariants pass for a completed `till` order | `invariants.ts#assertWorkOrders` :443-479; `invariants-extra.ts#assertTillageState` :1432-1445 | source-verified |
| Guard paths that fail safely: 0% capacity, missing field, unknown service, wrong phase, below-quote rate, external labour, insufficient funds | `machinery.ts` :964-970, :994-1009, :1100-1129, :1201-1223; `registry.ts#availableToolsForState` :510-512; `dispatcher.ts#invokeToolCore` :968-979, :1014-1035 | source-verified |
| Guard paths that do NOT fail safely: no-till, wet/frozen field, fractional acres | `machinery.ts` :1283-1309; `crop-operations.ts#applyFieldOperationCompletion` :1091-1180; `machinery.ts` :1001-1009 | source-verified |
| Published seed economics: seed 1 unprofitable, seed 3 profitable in scripted reference (service-level margin not isolated) | `README.md` :3-5; `CHANGELOG.md` :5-9; `lat.md/agent-readiness.md` :83 | committed-artifact |
| No fixed-seed service-level profitability evidence for `till` | repo-wide source search: no `till`-specific counterfactual lens; `lat.md/agent-readiness.md#Counterfactual lens coverage` :47-49 lists 113 lenses, none named for custom tillage | source-verified / committed-artifact |
| Design intent: fixed-seed 365-day reconciliation and honest economic reporting | prompt §2/§3 stage 12; `lat.md/scoring.md#NAV and outcomes` :7-19 | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** `get_machinery_status`, `get_contractor_market`, `hire_contractor`, `cancel_contractor_booking` (closed generated schemas; `registry.ts#TOOL_REGISTRY` :389-428; `input-schema-fallbacks.json`). **Evidence: source-verified.**
- **Registration/availability predicate.** One registration each; phase `*` reads, `M/A/E` mutations; external-labour gate `registry.ts#availableToolsForState` :510-512 and `dispatcher.ts#invokeToolCore` :968-979. **Evidence: source-verified.**
- **Handler.** Full immediate and bookOnly branches at `machinery.ts#hire_contractor.invoke` :894-1425; cancellation :1437-1503; Night settlement `coop-system.ts#settleDueContractorBookings` :402-515. **Evidence: source-verified.**
- **Engine mutation.** Deterministic pool/share from seed; field state, ledger, cash, machinery, work orders, reputation and scheduled bookings all mutated by the two paths described in stages 2/4/9. **Evidence: source-verified.**
- **Scheduler/Night caller.** `labor-system.ts#runNightDomainPasses` :606-611 runs `settleDueContractorBookings` at Night on all farms; `tick.ts#runTick` :99-104 runs canonical systems plus invariant check. **Evidence: source-verified.**
- **Persisted state + invariants.** `assertStateInvariants` runs on every tick and persisted read (`lat.md/invariants.md` :3-11; `tick.ts#runTick` :102-104). Contractor orders are `complete`, so tillage-policy and effectData-coupling invariants do not examine them. **Evidence: source-verified / committed-artifact.**
- **Observation/alert.** Settled/expired booking notices (`coop-system.ts` :503-510, :437-443); `buildObservation` contractor block and opportunity `custom_capacity` (stage 11). **Evidence: source-verified.**
- **Ledger/NAV settlement.** One posting per settlement; NAV reads the same ledger through `scoring.ts#defaultPricers` :148-156 and prices compaction in `environmentalQualityBreakdown` :287, :347. **Evidence: source-verified.**
- **Exact source symbols.** `contractor-capacity.ts#contractorPoolCrewDays#contractorBookedShare#bookContractor#reputationAdjustedContractorCapacityPct`, `machinery.ts#hire_contractor#cancel_contractor_booking`, `coop-system.ts#settleDueContractorBookings`, `labor-system.ts#runNightDomainPasses`, `tick.ts#runTick`, `invariants.ts#assertStateInvariants`, `scoring.ts#scoreFarmRun`. **Evidence: source-verified.**

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass (source) | Tools present once. |
| Reachable | Pass (source) | Predicates present. |
| Executed | Pass (source) | Handlers and Night caller present; no runtime re-probe. |
| Effective | Partial (source) | Real effect, but no-till/wet bypasses remain (CT-01, CT-03). |
| Observable/recoverable | Partial (source) | Missing next-tool alerts (CT-11). |
| Settled/durable | Pass (source) | Ledger/field/standing persist. |
| Repeatable/economical | **Not verifiable** | No authorized dispatcher probe; no `till`-specific counterfactual or margin evidence; published seed profitability is whole-farm, not this service. |

## Economic result (separate)

**Not verifiable.** Source-derived arithmetic establishes the price band (2500–6250¢/acre) and the crew-day formula, but cannot establish that a fixed-seed 365-day run can profitably hire till, that peak exhaustion is reachable in a particular seed's peak week, or that a cancelled/honoured booking nets a positive seedbed return. The published reference is whole-farm and seed-specific (seed 1 unprofitable, seed 3 profitable, per committed artifacts), and no service-level lens isolates `till`. No runtime success is claimed.

## Technical-support result (separate)

**Partially functional.** The core mutation, settlement and persistence chain is wired (`hire_contractor` → `applyFieldOperationCompletion` → ledger → Night → observation), but the compliance gates that make the service safe to use (no-till refusal, trafficability refusal, integer acreage, honoured-booking standing, complete observation) are missing or advisory.

Findings: CT-01, CT-02, CT-03, CT-11, CT-12, CT-16 (see [findings-and-fixes.md](findings-and-fixes.md)).
