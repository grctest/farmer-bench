# Stage 12 — Profit, invariants and repeatability

Verdict: **Not verifiable.** Structural persistence, invariants and NAV are source-verified, but no fixed-seed 365-day subsoiler run was authorized; work-order economics are caller-controlled, so entity profitability cannot be established. One seed or the whole-farm reference margin does not prove this implement profitable.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| `runTick` advances clock, runs systems in order, then `assertStateInvariants` | `engine/tick.ts#runTick:80-104`, `#CANONICAL_SYSTEM_ORDER:26` | source-verified |
| Ledger postings balanced; cash mirrored to finance | `engine/ledger.ts#postLedgerEntry:132`; `state/invariants.ts:11` | source-verified |
| Machine/order/soil invariants at every tick and persisted read | `state/invariants.ts:462-465, 795, 842, 895-905` | source-verified |
| NAV includes machinery resale and receivables; dual basis | `scoring.ts#computeNav:461-488`, `#scoreFarmRun`, `#forcedLiquidationNav` | source-verified |
| Compaction/condition persist across year boundary; lay-up year-tagged | `field-state.ts:61`; `machinery-system.ts:1002-1003, 1098-1103` | source-verified |
| Published seed-3 whole-farm reference profit | `README.md:3-5`; `CHANGELOG.md:5` | committed-artifact |
| Analysis frame seed/ruleset/horizon declared, no runtime probe | `state/opening-scenarios.ts#CANONICAL_OPENING_ID:23`; `core/calendar.ts:12,30`; `season/manager.ts#SEASON_HORIZON_DAYS:8` | source-verified / runtime not re-probed |

## Full trace

- **Public tool/action + schema.** Full lifecycle: `buy_machine`/`lease_machine` → `configure_machine` → `start_work_order`/`activate_work_order` → `get_observation` → `repair_machine`/`schedule_maintenance`/`lay_up_machine` → `sell_machine`/auction; all schemas via fallback or closed declarations already catalogued in stages 1–11.
- **Registration/availability predicate.** One registry (`tools/registry.ts#TOOL_REGISTRY:380`), uniqueness at `:432`, provider view `:520`, state availability `:498`; no duplicate or placeholder for this loop.
- **Handler.** Each synchronous action posts through `applyEffects`/`postLedgerEntry` and mutates canonical state; dispatcher validates (`tool-validation.ts#validateToolArgs`), normalizes (`registry-types.ts#normalizeToolArgKeys:276`, applied at `dispatcher.ts:1387`), enforces idempotency (`dispatcher.ts#idempotencyKey:775`, `#invokeTool:798`).
- **Engine mutation.** Canonical systems run in `engine/systems.ts#createStandardSystems` order; machinery tick, scheduler, agronomy, finance night all consume persisted state.
- **Scheduler/Night caller.** `runTick` (`:80`) and `endPhase` commit snapshots; night machinery/lay-up/cold exposure and finance settlement run in fixed order.
- **Persisted state + invariants.** Every tick boundary calls `assertStateInvariants`; persisted reads re-run it; machine ids unique, resale/purchase non-negative integers, ledger cash = `finance.cashCents`.
- **Observation/alert.** `buildObservation` reads persisted truth each round; enabling tools surfaced in alerts/opportunities (partial for machinery notices — SUB-14).
- **Ledger/NAV settlement.** NAV fold includes machinery and receivables; sales post single balanced entries; held vs forced-liquidation bases always returned.

## Verdict detail

- **Technical support:** partially functional (core loop reaches real cash/soil state, but SUB-02/03/04/05/06/07 defeat the specific deep-tillage entity semantics).
- **Economic viability:** not verifiable. No dispatcher probe was run; `implementWidthM`/`speedKmh` are caller-controlled (SUB-01), so cost per acre cannot be derived from source. Published reference NAVs are whole-farm and dated, not subsoiler-specific.
- **Repeatability:** structural (invariants/NAV) verified in source; a second-year empirical run was not authorized.

## Findings

All SUB-01…SUB-14 bear on this verdict, chiefly SUB-01/02/03/04/05/06/07. See `findings-and-fixes.md`.
