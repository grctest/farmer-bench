# Stage 12 — Profit, invariants and repeatability

**Evidence class: `source-verified` for wiring; `committed-artifact` for reference NAVs; runtime `not re-probed`.**

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` are engine APIs; `get_observation` / `get_farm_status` expose reads. |
| Reachable | PASS | Every phase/tick calls them via canonical systems. |
| Executed | PASS | `runTick` advances clock, runs systems, checks invariants (`engine/tick.ts:80`); persisted reads re-run invariants. |
| Effective | PARTIAL | Ledger is balanced and NAV includes herd buckets, but **calf grade/wean economics are broken** (BC-01..04), so profit mechanics are not trustworthy for this entity. |
| Observable / recoverable | PASS | Observations, notices, result codes; `recovery` via enabling tools. |
| Settled / durable | PASS | Double-entry postings; `stateHash` recomputed; snapshots deduped; year boundary persistence for `breeding.daysBred`, `weanedHead`, `manureKg`, genetics. |
| Repeatable / economical | **NOT VERIFIABLE** | No fixed-seed 365-day probe authorized; reference is seed-3 `committed-artifact`, not proof of a cow-calf season. |

## Full trace

| Trace element | Reality (source symbol, file:line) |
|---|---|
| Public tool / exact schema | `get_observation`, `get_farm_status`, `end_day`/`end_phase`, `reflect`; schemas via `TOOL_REGISTRY` — `tools/registry.ts:380-429`, `exportToolSchemas` `:586-645`. |
| Registration / availability | `providerVisibleTools` — `tools/registry.ts:520-522`; `availableToolsForState` — `:498-517`; reflection window — `:446-468`. |
| Dispatch | `createSession` — `runner/dispatcher.ts:355`; `invokeTool` `:798`; idempotency/hash in `invokeToolCore` `:881`; validation `runner/tool-validation.ts:39`; normalization `tools/registry-types.ts:276`. |
| Handler / engine mutation | `endPhase` → `runTick` (`engine/facade.ts`, `engine/tick.ts:80`); `CANONICAL_SYSTEM_ORDER` includes livestock after agronomy — `tick.ts:26`; `createLivestockSystem.run` — `engine/livestock.ts:338-681`; `assertStateInvariants` — `engine/state/invariants.ts:89`. |
| Scheduler / Night caller | `createStandardSystems` — `engine/systems.ts`; night domain passes — `engine/labor-system.ts#runNightDomainPasses` (health/reproduction/processing/forage/predation/work windows/etc.); Night finance order — `engine/finance-system.ts#createFinanceSystem`. |
| Persisted state + invariants | `FarmState` core + optional seams — `state/types.ts`; `stateHash` recomputed — `engine/facade.ts#stateHash`; snapshot dedupe — `persistence/snapshot-storage.ts#writeSnapshotImpl`; `assertNoCatalogReferences` — `state/catalog-reference.ts`. |
| Observation / alert | `buildObservation` — `engine/observe.ts:1669`; `visibleProfitOpportunities` — `profit-opportunities.ts`; enabling tools via `observe-alerts.ts#noticeEnablingTool`. |
| Ledger / NAV settlement | `postLedgerEntry` — `engine/ledger.ts:132`; `accountBalanceCents`; balanced posting enforcement; `computeNav` — `scoring.ts:635`; `forcedLiquidationNav` `:794`; `scoreFarmRun` `:813`; terminal herd value — `zone-observability.ts#livestockNavValueCents:304` (rescales opening baseline by surviving head/health/condition). |
| Year-boundary persistence | `herd.breeding.daysBred` integer persists (no year reset); `herd.weanedHead`, `herd.manureKg`, `genetics.records` (cap 400), `colostrum` reset helper `resetColostrumForYear` — `livestock-nutrition.ts:361-376`; absolute day `absoluteRunDay` — `core/calendar.ts`. |

## Guard-path reconciliation (all `source-verified`, none re-probed)

| Guard | Expected | Current source result |
|---|---|---|
| Out-of-range herd (41 head) | Reject | `HOUSING_CAP_EXCEEDED` — `registry-livestock-sales.ts:1185-1191` |
| Early breeding (age/BCS) | Reject | `BREEDING_NOT_READY` — `registry-livestock-husbandry.ts:305-332` |
| Missed colostrum | Reduced calf health | `neonatalMortality` up — `livestock-tick-helpers.ts:305-309` |
| Dystocia | Calf/dam loss unless assisted | `dystociaAtCalving` — `livestock-husbandry.ts:452-495` |
| Open-cow cull | `open_cow` 0.72× | `cullClassForHerd` — `livestock-cohorts.ts:1285-1295` |
| Withdrawal sale | Blocked | `livestockSaleGate` — `livestock-sale-gate.ts:292-310` |
| **Early calf sale** | Reject | **Fails — BC-01**, `process_livestock` mints full-price calf |
| **Forged wean** | Reject | **Fails — BC-02**, `weanFollowup` trusts caller args |

## Findings

- **BC-14 (verdict-level):** technical support is partially functional but **economic viability is not verifiable**. Source-only arithmetic confirms 283 d gestation and 343 d calving interval are both < 365 d, but cannot show that a fixed-seed cow-calf season reaches a profitable terminal state. Published reference NAVs (`README.md:3`, `CHANGELOG.md:12`) are `committed-artifact`; seed 1 remains unprofitable there. Do not infer herd profitability from them.
- **BC-01..04** all damage the profit loop: value can be created without a grown calf, and the growth/grade levers advertised to the agent have no economic effect.

## Regression scenarios

- Positive (proposed, not executed): with authorization, run seed 3 `standard` 365 d: buy 6 head, feed hay+mineral, breed day 1, calve ~day 284, wean at ≥180 d/≥87.5 kg, cull one open cow, apply manure, score; assert balanced ledger, `weanedHead>0`, surviving `breeding.daysBred` or calf, and deterministic `stateHash` across two runs.
- Negative (proposed): the same run with `process_livestock product:'beef-calf'` on day 7 currently returns `OK` and full catalog revenue (BC-01); after fix it must return `WEAN_NOT_READY`. A second identical seed run must produce bit-identical NAV/stateHash; any divergence fails determinism.
