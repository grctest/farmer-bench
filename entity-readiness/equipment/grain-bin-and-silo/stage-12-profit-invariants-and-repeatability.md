# Stage 12 — Profit, invariants and repeatability

**Verdict: Not verifiable.** Source confirms the bookkeeping path (`runTick` → `buildObservation` → `postLedgerEntry` → `scoreFarmRun` → `assertStateInvariants`) and that prep/condition/quality fields persist across ticks and year indexes. No dispatcher probe or full-season run was executed, so no terminal-state or profitability claim can be made; committed artifacts publish seed-1 unprofitable and no storage-specific band.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `end_day`/`end_phase`/`get_observation`/`sell_structure`/`get_structure_status` registered and phase-gated. |
| Reachable | Pass | Horizon guard in dispatcher (`runner/dispatcher.ts:1198-1223`) and `phase-controller.ts#parseSleepRequest`. |
| Executed | Source-only | `runTick` (`engine/tick.ts:80-106`) runs 16 systems in canonical order, then invariants; not executed here. |
| Effective | Source-only | Night shrink/grade/ledger postings wired; arithmetic not runtime-probed. |
| Observable + recoverable | Pass (source) | `buildObservation` (`engine/observe.ts:1669`) projects storage, deadlines, notices, opportunities; `get_observation({mode:'delta'})` routed via dispatcher. |
| Settled + durable | Pass (source) | Ledger cash/NAV reconciliation (`engine/scoring.ts:868-877`); snapshots validated on read (`engine/state/invariants.ts:89`). |
| Repeatable + economical | Not verifiable | Second-year persistence of prep/failure/condition is source-plausible but not probed; economics unresolved (BS-08). |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| 365-day / 1460-tick horizon, 4 phases | source-verified | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`/`TICKS_PER_CROP_YEAR`; `engine/clock.ts#PHASE_WINDOWS` :20-45 | Confirmed |
| `runTick` advances clock, runs systems, checks invariants | source-verified | `engine/tick.ts#runTick` :80-106; `#CANONICAL_SYSTEM_ORDER` :26-43 | Confirmed |
| Prep, condition, quality persist across ticks/year indexes | source-verified | `StructureState.lastBinPrepYearIndex`/`Day` (`engine/state/storage-state.ts:21-23`); `InventoryStorageQualityState.storedYearIndex`/`storedDay` (`:75-77`); `market-system.ts:196-199` elapsed arithmetic | Confirmed |
| Ledger/NAV post once and reconcile | source-verified | `engine/ledger.ts#postLedgerEntry` :132, `#assertLedgerBalanced`; `engine/scoring.ts#reconcileNavBreakdown`/`assertNavBreakdownReconciles` :868-877 | Confirmed |
| Invariants survive next tick and year boundary | source-verified | `engine/state/invariants.ts#assertStateInvariants` :89 (called in `runTick:102-104` and on persisted reads per `lat.md/invariants.md:5`) | Confirmed |
| Guard paths fail safely | source-verified | stages 2, 5, 11 matrices | Confirmed for overfill/spread/entry/double-sale; not for failed-bin rate (GB-01) |
| Fixed-seed 365-day terminal state reachable without harness faults | not probed | No runtime evidence produced by this audit | Not verifiable |
| Storage profitability / second-year economics | committed-artifact + not probed | `README.md:3-5`, `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json` (seed 1 −2,103,118¢; seed 3 +431,722¢) | No storage band; BS-08 |

## Full trace

- **Public tool/action + exact schema.** `end_phase`/`end_day`/`get_observation` (dispatcher-owned, phase/reflection gating at `runner/dispatcher.ts:1195-1234`); `get_structure_status`, `get_infrastructure_status`, `get_storage_status`, `get_storage_risk` (`tools/registry/observability.ts:128-179`), `sell_structure` for terminal liquidation.
- **Registration/availability predicate.** `TOOL_REGISTRY` (`tools/registry.ts:380-429`), `providerVisibleTools` (`:520`), `exportToolSchemas` (`:586`), `availableToolsForState` (`:498`); horizon clamp `runner/dispatcher.ts:1198-1223`; sleep clamp `runner/phase-controller.ts#parseSleepRequest`.
- **Handler.** Multi-tick advancement is via `end_phase`/`end_day` → `runTick` systems, not a single storage tool handler; `sell_structure` (`tools/registry/structures.ts:69-192`) is the terminal disposal handler.
- **Engine mutation.** Per-tick: `advanceWetHoldingClocks` (`engine/market-system.ts:233`), Night shrink and grade aging (`:293-372`), ledger posting (`:384-405`), `structuresWearNight` (`engine/finance/household-night.ts:13-29`), `advanceInfrastructureNight` (`engine/automation.ts:318-329`), `advanceStoredCropQuality` (`engine/agronomy.ts:1365`).
- **Scheduler/Night caller.** `createSchedulerSystem` (`engine/scheduler/index.ts:1317`) runs night automations only at `completedClock.phase === 'night'` (`:1329-1336`); `createMarketSystem` (`engine/market-system.ts:129-620`) applies shrink only at `clock.phase === 'night'` (`:254`).
- **Persisted state + invariants.** `FarmState` core + optional seams (`engine/state/types.ts`), canonical hashing (`engine/state/canonical.ts`), `assertStateInvariants` (`engine/state/invariants.ts:89`), storage/infrastructure/ledger sub-checks (`:371-440`, `engine/infrastructure-assets.ts:540-638`, `engine/ledger.ts`).
- **Observation/alert.** `buildObservation` (`engine/observe.ts:1669`, projected at `:1759`, `:2438`) includes `storage` (`engine/observe-views.ts:282-330`), `grainStorageView`, asset-sales slice (`:837-855`), infrastructure view (`engine/observe.ts:1191-1250`), notices/deadlines/opportunities; `get_storage_status` risk read.
- **Ledger/NAV settlement.** `postLedgerEntry` (`engine/ledger.ts:132`) / `accountBalanceCents` (`:194`); `scoreFarmRun` (`engine/scoring.ts:813`), `computeNav` (`:635`), dual basis + forced-liquidation haircuts (`engine/scoring.ts:652-693`); `terminalSettlementPosting` (`season/attempt.ts`) posts only on liquidation basis.
- **Year boundary.** `lastBinPrepYearIndex`, `storedYearIndex`, `failedYearIndex`, `lastInspectedYearIndex` store absolute year indexes; `binPrepSpoilageMultiplier` (`engine/storage-logistics.ts:196-199`) and `advanceStoredCropQuality` (`engine/crop-quality.ts:469-482`) compute elapsed via `yearIndex*365 + day`. No runtime probe confirmed survival across the boundary.

## Findings

- **BS-08 (High, economic/design)** — no runtime proof of persona profitability and no storage-specific counterfactual band; committed artifacts show seed-1 unprofitable.
- **GB-01/03/04/05 (High)** — unresolved mechanics that would distort any second-year economics if not fixed.
- **GB-11 (Low)** — observation lacks prep freshness, weakening the agent's ability to plan a second storage year.

Economic method note: source-derived arithmetic can establish an impossibility (e.g. a day-1 prep cannot remain fresh past day 181), but cannot establish that a dispatcher path succeeds or that a seed is profitable. This stage therefore reports **Not verifiable** for the economic result and makes no runtime-success claim.
