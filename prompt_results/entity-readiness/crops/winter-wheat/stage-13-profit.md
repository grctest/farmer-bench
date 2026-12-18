# Stage 13 — Profit, invariants and repeatability

**Verdict: Not verifiable / not viable in the 365-day scored horizon.** Evidence class: `source-verified` for wiring; no runtime probe.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Inputs: 1.35M seeds/ac, 90 lb N split, P/K, lime, Feekes fungicide, 308 L/ha planting, fuel, drying, freight, insurance, custom work | `winter_wheat.json`; `engine/crop-nutrients.ts`, `engine/fertilizer.ts`, `engine/crop-interventions.ts`, `engine/machinery-system.ts`, `engine/drying.ts`, `engine/crop-haul.ts`, `engine/insurance.ts` — all post through `postLedgerEntry` | source-verified |
| Graded 600¢/bu grain sale + straw sale, receivables, inventory, NAV | `engine/market-sale-paths.ts#settledLotPriceCents`, `engine/elevator.ts#buildSettlementTicket`, `engine/scoring.ts#scoreFarmRun`; straw once-key | source-verified |
| Ledger/NAV correct on both sides of Day-365 save; autumn costs year 1, summer revenue year 2 | `persistence/run-store.ts:451` `scoreFarmRun(openingState, terminalState, outcome)`, `:1054` `assertStateInvariants`; `engine/state/invariants.ts`; `engine/tick.ts:117` | source-verified |
| Second season durable rotation memory / pathogen pressure / stubble-residue | `engine/crop-quality.ts#rotationPathogenPressure`, `#ROTATION_PATHOGEN_HOST_GROUPS:1659`, `lat.md/crops.md:110` (last four seasons); `engine/tillage-policy.ts` residue | source-verified |
| Guard paths fail safely (late planting, un-vernalized, untrafficable, broken combine, wet bin) | `tools/registry-work-order-planting.ts`, `engine/phenology.ts#stageForStandGdd`, `engine/soil.ts#isTrafficable`, `engine/harvest.ts#rockIngestionOutcome` (`outOfService`/`readyTick`), `engine/bin-entry.ts#binEntryAllowed` | source-verified |
| **Horizon makes the year-2 summer revenue unreachable** | `HARVEST_HORIZON_REQUIREMENTS.winter_wheat = 730`; `harvest.year_offset = 1`; default 365-day horizon → WW-01 | source-verified |
| **Seed cost floor distorts the input ledger** | `seed.json#seed-winter_wheat` 1¢/seed → WW-03 | source-verified |
| Provisional low-confidence magnitudes | `winter_wheat.json#provenance` → WW-05 | source-verified |

## Complete trace

- **Public tool / action + schema:** full public surface used by a season: observation/field-work/scheduler/finance/markets/storage/machinery tools (assembled in `tools/registry.ts#TOOL_REGISTRY`, filtered by `#availableToolsForState`, exported by `#exportToolSchemas`).
- **Registration / availability:** `tools/registry.ts` plus domain groups; no duplicate registration (per `lat.md/tool-domains.md`).
- **Handler / dispatcher:** `runner/dispatcher.ts#invokeToolCore` applies `validateToolArgs`/`normalizeToolArgKeys` then `tool.invoke`; `assertStateInvariants(nextState)` at `runner/dispatcher.ts:1620`; batched calls apply independently.
- **Engine mutation / Night:** `engine/tick.ts#runTick` (4 phases/day, 1,460 ticks in 365 days), `engine/market-system.ts#createMarketSystem`, `engine/agronomy.ts#createAgronomySystem`, `engine/finance/*` Night sweeps.
- **Persisted state / invariants:** snapshots via `persistence/run-store.ts`, `persistence/snapshot-storage.ts:354`, `persistence/run-manifest.ts:114` all call `assertStateInvariants`; catalog hash pins the bundle (`catalog/loader.ts#hashCatalogBundle`, `engine/facade.ts#restoreRun`).
- **Observation / alert:** `get_observation`, `get_nav_breakdown`, `get_cash_flow_statement`, deadline wall, opportunity/alerts (all read-only, phase `*`).
- **Ledger / NAV settlement:** `engine/ledger.ts#postLedgerEntry` double-entry; `engine/scoring.ts#scoreFarmRun` holding + forced-liquidation NAV; bankruptcy forces liquidation basis; `scoreFarmRun` at `season/attempt.ts:632`, `runner/lifecycle-drivers.ts:1616`.
- **Exact symbols:** as in matrix; all `source-verified`.

## Findings / verdict rationale

- **Technical support:** partial. All ledger, NAV, invariant and Night machinery is live and source-verified. The only reason the loop fails is configuration/horizon (WW-01) plus the Feekes mis-anchoring (WW-02) and cost/facts defects (WW-03/WW-04/WW-05).
- **Economic viability:** not demonstrated and, in the scored horizon, structurally negative — autumn establishment costs are posted with no corresponding harvest/sale revenue because the harvest is unreachable. No fixed-seed run was executed, so no attempt-level profitability claim is made; the scripted reference and any single seed are explicitly not used to infer crop profitability.
- **Repeatability:** a second season would carry rotation/pathogen/stubble state durably *if* a multi-year horizon were used; in 365 days the stand never reaches a state that could be carried to a second harvest. Guard paths are implemented and source-verified but not runtime-probed.

## Resolved since prior audit

- "Ledger/NAV not reconciling across boundary" — no source evidence of a defect; `scoreFarmRun` and `assertStateInvariants` are called on both save/restore paths and every dispatcher commit.
