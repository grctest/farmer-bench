# Stage 6 — Seed expense and the enterprise budget

**Result: fully functional.** Gates: **E/R/X/F/O/S/P pass.**

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| `seedCostCentsPerAcre` finds `seed-<cropId>` and multiplies catalog seeds/ac by catalog per-seed price: cut flowers 45,000 × 8c = 360,000c/ac; ornamental sunflower 18,000 × 12c = 216,000c/ac. One-cent floor fallback does not trigger (prices 8c/12c > 1c) | `catalog/economics.ts#seedCostCentsPerAcre` (84–115), `#findSeedProduct` (234–239), `#FLOOR_PRICED_SEED_COST_SHARE` (23) | source-verified |
| `grossRevenueCentsPerAcre` uses `bunch/ac` × `bunch` price: cut flowers 12,000 × 650c = 7,800,000c/ac; ornamental sunflower 5,400 × 900c = 4,860,000c/ac — bunch basis, not oilseed bushel/lb | `catalog/economics.ts#grossRevenueCentsPerAcre` (56–75); crop JSON `yield_ceiling.unit='bunch/ac'`, `base_price.unit='bunch'` | source-verified |
| `cropEconomicIndicators` returns gross margin, break-even yield (bunch), seed-cost share and machine hours; `provenanceGaps` lists all flower fields as `estimate`/`low` | `catalog/economics.ts#cropEconomicIndicators` (162–195), `#provenanceGaps` (198–211) | source-verified |
| Seed expense posts once through `postLedgerEntry` as `seed` debit / inventory-or-cash credit, keyed by `seedSettled` + `inputMarketSeedConsumption.workOrderIds` | `tools/registry-work-order-planting.ts#postPlantingSeedExpense` (517–626), `#markPlantingSeedSettled` (226–241); `engine/scheduler/index.ts` (1441–1495) | source-verified |
| `seed` is an expense account in the chart; `postLedgerEntry` rejects unbalanced postings; `computeNav`/`scoreFarmRun` read ledger balances | `engine/ledger.ts#CHART_OF_ACCOUNTS` (line 91 `seed`), `#postLedgerEntry`; `engine/scoring.ts#computeNav` (1032), `#scoreFarmRun` (1305–1313) | source-verified |
| Flower enterprise budget aggregates ledger-settled bunch revenue and cost stack; seed expense is a separate ledger line, not a caller label | `engine/flower-enterprise.ts#flowerEnterpriseBudget`; `lat.md/flowers.md#Cooler capacity and enterprise budget` | source-verified |

## Complete trace

- **Public tool/action and schema.** No direct "post seed expense" tool; expense is an engine consequence of `create_planting_work_order`/dispatch. Read side: `get_crop_guide`, `get_nav_breakdown`, `get_balance_sheet`, `get_crop_budget` (`cropEconomicIndicators`).
- **Registration and availability.** Work-order tools in `fieldWorkToolEntries`; read tools in `observability`/`finance` groups, phase `*` where applicable.
- **Handler → engine mutation.** Booking with bound resources → `consumeSeedInventoryForPlantOrder` (if catalog present) → `postPlantingSeedExpense` debits `seed`, credits `inventory` (real seed) or `cash` (legacy provisional), then marks `seedSettled: true`. Queued orders defer posting to scheduler dispatch, which only posts when `seedSettlementRequired && seedSettled !== true`.
- **Scheduler/Night caller.** `scheduler/index.ts#runScheduler` posts at activation; Night finance (`finance-system.ts`) closes periods and `computeNav` reads the journal.
- **Persisted state and invariants.** `state.ledger`, `finance.cashCents`, `effectData.seedSettled`, `inputMarketSeedConsumption.workOrderIds`. Ledger balance invariant guards every tick (`assertStateInvariants`).
- **Observation/alert.** `get_nav_breakdown`/`get_balance_sheet` expose the posted expense; `cropEconomicIndicators` publishes the advisory per-acre seed cost and `provenanceGaps` flags its estimate provenance.
- **Ledger/NAV settlement.** At most one posting per order/delivery; `seed` expense flows to equity/cash via the balanced journal and into NAV. Scoring includes the ledger-derived balances.
- **Exact source symbols.** As in the evidence matrix.

## Arithmetic (source-derived, advisory)

| Crop | Seed cost/ac | Gross revenue/ac | Seed share | Gross margin before N |
|---|---|---|---|---|
| `cut_flowers` | 360,000c ($3,600) | 7,800,000c ($78,000) | 4.62% | 7,440,000c − N |
| `sunflower_flowers` | 216,000c ($2,160) | 4,860,000c ($48,600) | 4.44% | 4,644,000c − N |

All inputs are `estimate`/`low`; these are catalog indicators, not measured
profitability (see stage 10 and FLW-05).
