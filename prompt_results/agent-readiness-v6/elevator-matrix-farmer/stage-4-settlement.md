# Stage 4 — Settlement

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

settle_elevator (M/A/E) for hauled lots and sell_spot (E) for spot; grade discounts, shrink, drying credits, cracked/mixing/inspection dockage, mycotoxin, malting/IP value and one inventory/cash posting; parity with settle_specialty_contract, sell_direct and crop redirection.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/logistics.ts#settle_elevator; src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot; src/farmbench/tools/registry/markets.ts#marketsToolEntries` | all sale entries registered once | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#settle_elevator / #sell_spot` | lotId/quantityBu/inspect/scheduleHaul keys admitted; caller price keys filtered | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated closed validation | source-verified |
| Handler | `src/farmbench/tools/registry/logistics.ts#settle_elevator` | builds ticket, checks lien, consumes lot, posts cash | source-verified |
| Engine mutation | `src/farmbench/engine/elevator.ts#buildSettlementTicket / #elevatorSettlementWithReputation; src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | one authoritative grade/counterparty price | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts#settleLimitOrdersNight` | second, unguarded Night sale path | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/storage-state.ts#InventoryLotState` | lot quantity decremented once | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | postings and notices surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | cash debit / crop_sales credit balanced | source-verified |

## Positive path

settle_elevator reconciles preview ticket lines to one cash posting with paid bushels and remaining lot quantity; caller basis/discount marks are clamped or ignored.

## Negative / guard path

The no-lot settle_elevator calculator is not a sale; Night limit-order fills bypass lien/identity (V30-01); sell_spot omits missed-window standing (V30-02).

## Exact citations

- `src/farmbench/tools/registry/logistics.ts#settle_elevator`
- `src/farmbench/engine/elevator.ts#buildSettlementTicket`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/engine/lender.ts#lienSaleGuard`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V30-01 | High | Night sale bypass. |
| V30-02 | Medium | sale-outlet standing parity gap. |
