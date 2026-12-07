# Stage 7 - Profit

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | every outlet for finished goods is a public tool (`sell_direct`, `sell_product`, specialty settlement) | source-verified |
| Reachable | Pass | requires finished lot + clean gates | source-verified |
| Executed | Pass | handlers mutate inventory, cash and contracts | source-verified |
| Effective | Pass | engine price register, not caller price (`value-added-processing.ts:206-214`) | source-verified |
| Observable/recoverable | Pass | blocked sales return specific codes and enabling tools | source-verified |
| Settled/durable | Pass | transformation cost, sale proceeds and shelf-life write-down each post once | source-verified |
| Repeatable/economical | Not established | no fixed-seed run executed | - |

## Trace

- **Revenue outlets:** `sell_direct`, `sell_product`, specialty contract settlement, channel sales.
- **Costs:** raw input value, line capital (`build_processing_line`), labour/energy/packaging per batch (`value-added-processing.ts:743-753`), spoilage haircut (`SHELF_LIFE_SPOILAGE_SHARE`), channel friction and receivables.
- **Receivables/inventory/NAV:** output lots in `inventory`, collections via `settleDueCollections`, NAV via `scoreFarmRun`.
- **Second cycle:** a second batch on the same line and a second sale are supported (capacity resets by day key).
- **Source symbols:** `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- **Evidence class:** source-verified.

## Economic result

Not established. The source shows no payback guarantee: `PROCESSING_LINES` prices are documented as provisional estimate/low bands calibrated to recover raw input plus labour/energy for a conforming batch sold inside shelf life (`value-added-processing.ts:48-54`). Without a fixed-seed run, the audit does not claim the enterprise is profitable. Technically the stage is fully supported; economically it is **partially functional / unproven**.
