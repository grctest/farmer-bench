# Stage 5 - Harvest

Goal: Evening `harvest` mints the saleable `honey_extracted` lb lot after capacity, contract, withdrawal, labour, grade and storage checks; distinguish extraction (labour, no lot), grade reads, mutating storage, forage, and standing reads.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `harvest`, `extraction`, `extraction_plan`, `grade`/`honey_grade`, `storage`/`dry_storage`, `forage`/`forage_report`, `standing`/`buyer_standing` all route through `manage_bees` | committed-artifact |
| Reachable | pass | harvest needs the Evening phase and excludes colonies rented for pollination; capacity-limited requests are successful partial harvests, retries rejected | committed-artifact |
| Executed | pass | `harvestApiaryHoney` mints the lot; `manageBeesExtraction` is read-only and reports `mintsLot:false` with `enablingTool: manage_bees action=harvest` (resolved HNY-02) | committed-artifact |
| Effective | **partial** | `storage` recomputes honey grade and inventory value from caller-supplied moisture/purity/temperature/humidity/days | source-verified (`src/farmbench/tools/livestock/registry-livestock-bees-storage.ts:20-70`) |
| Observable / recoverable | pass | honey withdrawal hold blocks sale with a retryable code; storage economics reported | committed-artifact |
| Settled / durable | pass | harvest labour posts from state worker wages or the loaded owner rate; storage cost posts once | committed-artifact |

## Trace

- Actions: `harvest`, `extraction`, `grade`, `storage`, `forage`, `standing`.
- Owner symbols: `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`, `#honeyTradeBlocked`; `registry-livestock-bees-storage.ts#manageBeesStorage`; `src/farmbench/engine/apiary-quality.ts#honeyGrade`, `#apiaryStorageQuality`, `#harvestCapacity`.
- Night caller: `advanceHoneyStorage` on Night.
- Invariants: lot quantity non-negative; `honeyLotHoldUntilTick`.
- Ledger/NAV: extraction wages, storage cost, honey inventory value.

## Findings

- **HNY-06 (High)** `manage_bees action=storage` lets the caller choose the grade and inventory revaluation. See `findings-and-fixes.md`.
- **HNY-08 (Low)** `labourRateCentsPerHour` is read by the handler but absent from the generated schema; `sell_honey`/`sell`/`trade` route only to the honey-trade block and then fall through to `VALIDATION_ERROR`. See `findings-and-fixes.md`.
