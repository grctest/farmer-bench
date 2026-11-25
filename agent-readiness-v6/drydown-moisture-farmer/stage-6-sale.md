# Stage 6 — Sale

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Compare settle_elevator (M/A/E) and sell_spot (E) for severe-moisture rejection, drying/shrink, grade/mycotoxin, lien, delivery and caller-price gates; trace ELEVATOR_REJECTED to dry_batch, paid vs gross bushels, ticket reconciliation and inventory/NAV.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/logistics.ts#settle_elevator; src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` | both sale entries registered once | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#settle_elevator / #sell_spot` | lotId/quantityBu/quantity/scheduleHaul keys admitted; price keys filtered | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated closed validation | source-verified |
| Handler | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` | severe moisture gate returns ELEVATOR_REJECTED with dry enabling tool | source-verified |
| Engine mutation | `src/farmbench/engine/elevator.ts#elevatorMoistureDisposition / #buildSettlementTicket; src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | shrink/drying/grade value from persisted lot | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts#settleLimitOrdersNight` | unguarded Night fill path | source-verified |
| Persisted state / invariants | `src/farmbench/engine/lender.ts#lienSaleGuard` | tool handlers check lien | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | sale notices and lot state surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | cash/crop_sales posting and NAV cash | source-verified |

## Positive path

A rejected wet lot returns ELEVATOR_REJECTED with its gate and enabling tool; an accepted lot reconciles ticket lines to paid bushels and one cash posting.

## Negative / guard path

A Night limit-order fill sells the same wet lot without the severe-moisture gate (V31-02); no runtime parity proof.

## Exact citations

- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
- `src/farmbench/tools/registry/logistics.ts#settle_elevator`
- `src/farmbench/engine/elevator.ts#elevatorMoistureDisposition`
- `src/farmbench/engine/market-system.ts#settleLimitOrdersNight`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V31-02 | Medium | wet-lot Night sale bypass. |
