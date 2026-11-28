# Stage 7 — Harvest and sale — chicken farmer

**Verdict: Fully functional. Evidence: source-verified.**

Eggs collect into inventory with the egg/dozen conversion; `process_livestock` mints spent-hens/meat-chicken lots; every outlet applies the same gate and posts once.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Handler → settlement | Evidence |
|---|---|---|---|---|
| Exposed | `manage_livestock collect`, `process_livestock`, `send_to_processing`, `manage_livestock sell/auction`, `sell_product` | `tools/livestock/registry-livestock.ts`, `registry-livestock-sales.ts`, `tools/registry/animal-care.ts#animalCareToolEntries`, `tools/registry/markets.ts` | all provider-visible | source-verified |
| Unit integrity | egg → dozen conversion | `registry-livestock-sales.ts:485–487`, quality at `:213,240` | integer units; caller price ignored | source-verified |
| Lot mint | `animal-care.ts:1020` | `process_livestock` mints `spent-hens`/`meat-chicken` lots | provenance from herd state | source-verified |
| Sale gate | `engine/livestock-sale-gate.ts#livestockSaleGate` | shared by all outlets | withdrawal/standstill/certificate/quality gates | source-verified |
| Value write-down | `engine/livestock-value.ts#removeHeadAndValue` | single proportional head/value write | `valueRemoved + remaining == startingValue` invariant | source-verified |
| Cash / receivable | `engine/market-sale-paths.ts#settledLotPriceCents`, `engine/ledger.ts#postLedgerEntry` | engine quote only | one posting per sale; NAV reconciles | source-verified |

## Trace

- **Exposed / reachable:** all outlets registered; sale requires passing herd/lot state, not caller labels.
- **Executed / effective:** collection reduces flock egg units and adds integer inventory; processing mints lots; receivables/cash derive from engine quotes.
- **Observable / recoverable:** every rejected sale names the failing gate and enabling tool.
- **Settled / durable:** unique lot ids and single postings; `assertPoultryState` and `assertStateInvariants` hold after ticks.
- **Repeatable:** second collection/sale cycle works; guard paths fail safely.

## What works
All-outlet gate parity, caller-price rejection, provenance-safe lot minting, unique ids.

## What is broken or missing
No sale-stage finding. Withdrawal readout gap (CHK-05) affects pre-sale planning only.

## How to fix
None for settlement; see CHK-05 for the pre-sale status tool.
