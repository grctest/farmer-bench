# Stage 6 — Production and sale — solo do-it-yourself farmer

**Verdict: Fully functional. Evidence: source-verified.**

Whichever crops/animals the solo farm runs must reach a sellable lot, delivery/direct sale, cash/receivable, inventory reduction and NAV with all sale gates and rejection recovery.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Handler → settlement | Evidence |
|---|---|---|---|---|
| Exposed | crop work orders + `sell_spot`; livestock `manage_livestock sell`, `process_livestock`, `sell_product` | registered crop/animal/market groups | all provider-visible | source-verified |
| Sale gates | `engine/livestock-sale-gate.ts#livestockSaleGate`, `engine/food-safety.ts`, label/REI gates | single authoritative gate | standstill/withdrawal/certificate/quality | source-verified |
| Pricing | `engine/market-sale-paths.ts#settledLotPriceCents`, `engine/elevator.ts#buildSettlementTicket` | engine-derived | caller price ignored; one posting | source-verified |
| Ledger / NAV | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun` | balanced entries | inventory reduction reconciles | source-verified |
| Invariants | `engine/state/invariants.ts#assertStateInvariants`, `invariants-livestock.ts` | commit boundaries | hold across ticks | source-verified |

## Trace

- **Exposed / reachable:** public sale paths reachable without hired labour.
- **Executed / effective:** lot creation and sale mutate persisted state; no phantom revenue.
- **Observable / recoverable:** every rejection names the failing gate and enabling tool.
- **Settled / durable:** cash/receivable and inventory post once; NAV reconciles.
- **Repeatable:** second sale cycle works.

## What works
All-outlet gate parity and engine pricing are live; solo operation does not bypass a gate.

## What is broken or missing
No production/sale-stage finding.

## How to fix
None required.
