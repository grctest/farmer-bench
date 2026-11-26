# Stage 13 — Profit, invariants and repeatability (`sorghum`)

Gate result: **Not verifiable (source-only)** for economics; **Partially functional** for technical support. All cost/revenue seams are source-wired and invariants are enforced, but no fixed-seed 365-day sorghum NAV/cash result was produced and no hot-dry-site comparison to corn was run.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Class | Gates |
|---|---|---|---|
| 70,000 seeds/ac, 100 lb/ac N reference, P/K, lime, crop protection, 35 L/ha planting are catalog/tool inputs | `sorghum.json:33-43,103`; `seed.json:86-90`; `registry-work-orders.ts`, `registry/inputs.ts` | source-verified | Reachable |
| All listed costs post through double-entry ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry:132`, `#assertLedgerBalanced`; `finance-system.ts#createFinanceSystem` | source-verified | Settled |
| Graded 450¢/bu sale, receivables, inventory and NAV | `markets.ts#sellSpotLot`, `market-sale-paths.ts#settledLotPriceCents`, `scoring.ts#scoreFarmRun:813-874`, `#cropAssetValues` | source-verified | Settled |
| Invariants re-run at commit, tick, scheduler and persisted reads | `invariants.ts:89`; callers `facade.ts:187,247,309`, `tick.ts:103`, `scheduler/index.ts:884`, `snapshot-storage.ts:344` | source-verified | Settled |
| Rotation memory, pathogen pressure and residue state persist across year roll | `crop-quality.ts#refinedRotationQualityFactor`, `#rotationPathogenPressure`; `field-history.ts#mergeFieldZoneHistoriesToField`; `state/field-state.ts` | source-verified | Settled |
| Guard paths fail safely (late planting, untrafficable field, broken combine, wet bin) | `registry-work-order-planting.ts:149-161`; `soil.ts#soilTrafficabilityReason:462`; `registry-work-order-activation.ts`, `machinery.ts#machineGrounded`; `drying.ts#binEntryAllowed:740` | source-verified | Recoverable |
| Hot-dry-site sorghum vs corn thesis: source-derived difference exists (no Ky overlay vs Ky overlay; 38 vs 30 °C ceiling) but **not demonstrated** by a run | `agronomy.ts:114-139`, `yield.ts:190-221`, `phenology.ts:254-277`, `markets.ts:380-...` | source-verified | Effective (source only) |
| Published reference profitability flags are seed-specific and not a sorghum crop result | `README.md:3`, `lat.md/agent-readiness.md:83`, CHANGELOG committed-artifact | committed-artifact | n/a |

## Full trace

1. **Public tool/action + schema.** Input purchases (`buy_input`/`order_seed` via `registry/inputs.ts`), work orders (plant/spray/fertilize/harvest), `manage_storage`, `sell_spot`/`settle_elevator`, `get_observation`, `score` read. No caller-controlled price reaches settlement (`settledLotPriceCents`).
2. **Registration/availability.** One registration per tool; work orders capacity-bound; market/storage tools domain/phase gated; no duplicate registrations found.
3. **Handler.** Tool handlers derive prices/capacity/economics from catalog and live state (inputs quoting, sale paths, drying fees), with `ignoredArgs` for caller overrides.
4. **Engine mutation.** `runTick` (`tick.ts:80-...`) advances all systems in hash order: scheduler, agronomy, market, finance (`systems.ts:166-207`); yields settle into lots, lots into graded inventory, sales into cash/receivables.
5. **Scheduler/Night caller.** `createSchedulerSystem`, `createAgronomySystem`, `createMarketSystem`, `createFinanceSystem` all registered in `systems.ts`; night domain passes run on owner-only farms too (`labor-system.ts#runNightDomainPasses`).
6. **Persisted state + invariants.** `FarmState` (fields/stands/soil, inventory lots, ledger, finance, workOrders, fieldHistory); invariants at every commit (`facade.ts`, `tick.ts`, `scheduler/index.ts`, `snapshot-storage.ts`).
7. **Observation/alert.** `buildObservation` with alerts/deadlines/opportunities, `get_profit_levers`, `get_field_status`, `get_lot`, `get_market_report`, `get_upcoming_obligations`.
8. **Ledger/NAV settlement.** `postLedgerEntry` double-entry; `scoreFarmRun` includes inventory, growing crops, cash, receivables, structures, liabilities (`scoring.ts:452-598,813-874`); NAV survives the year boundary via snapshots.
9. **Exact symbols.** `facade.ts#createRun`, `#endPhase`, `#stateHash`, `tick.ts#runTick`, `systems.ts#createStandardSystems`, `ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`, `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants`, `market-sale-paths.ts#settledLotPriceCents`, `crop-quality.ts#refinedRotationQualityFactor` — source-verified.

## Gate assessment

- **Exposed/Reachable/Executed/Effective:** technical pass with the gaps recorded in stages 1–12.
- **Observable/recoverable:** technical pass.
- **Settled/durable:** pass — ledger balance, invariant re-check, snapshots and NAV persistence are source-wired.
- **Repeatable/economical:** **not verifiable** — no dispatcher probe, no test, no provider run; a second-season rotation/replay and a fixed-seed profitability figure are not established here. Published reference results are committed artifacts for a scripted driver, not a sorghum persona result.

Stage verdict: **Partially functional (technical) / Not verifiable (economic)** — the loop is source-complete, but neither profitability nor the hot-dry-site comparative thesis was demonstrated. Findings F-01, F-09, F-11.
