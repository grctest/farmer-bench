# Stage 6 — Sales

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tools: `sell_spot`, `sell_forage`, `sell_product`, apiary harvest/sale paths.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Markets registry | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | source-verified | Spot/product entries. |
| Spot settlement | `src/farmbench/engine/markets.ts#sellSpotLot` | source-verified | Engine price; caller price checked. |
| Inventory consumption | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | source-verified | Lot consumed once. |
| Honey sale | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified | Quality/withdrawal gates. |
| Forage sale | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` | source-verified | Hay/silage outlets. |
| Combined NAV | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Both enterprises in NAV. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Both enterprises reported. |

## Trace

- Each output settles through its own tool and lot identity; honey, forage and
  crop lots are distinct ids, so output cannot cross-contaminate.
- Withdrawal, lien and quality gates are enforced at each outlet.
- Cash posts to the shared ledger; combined NAV reads all lots exactly once.

## Verdict

**Fully functional (source-supported).** Separate lot settlement and combined NAV are source-wired. Runtime not re-probed.
