# Verification - output feeds enterprise

## What was verified (source-verified)

- Value-added processing: `src/farmbench/engine/value-added-processing.ts:1-300`
  (profiles, raw-input map), `400-600` (sale gates, batch state),
  `629-641` (active batches), `724-1009` (process), `1010-1215` (night and
  disposal); tool `src/farmbench/tools/registry/value-added-processing.ts`.
- Post-harvest: `src/farmbench/engine/postharvest.ts:45-160` (profiles),
  `433-650` (process), `650-818` (night); tool
  `src/farmbench/tools/registry/crop-animal-expansion.ts:75-170`.
- Diversified: `src/farmbench/engine/diversified-enterprises.ts:639-760`
  (conversion), `825-950` (energy weather and settlement),
  `1214-1335` (biogas), `1370-1510` (retirement), `1513-1622` (digestate);
  tools `src/farmbench/tools/registry/diversification.ts:190-560`.
- Inventory consumption: `src/farmbench/engine/storage-logistics.ts:885-925`;
  callers enumerated with `grep consumeInventoryQuantity` (11 sites).
- Sale consumption: `src/farmbench/engine/markets.ts:940-1070`
  (`sellSpotLot`), `tools/registry/markets.ts:200-240`, `market-channels.ts:840-890`,
  `engine/community.ts:430-460`, `engine/market-system.ts:1789`,
  `engine/marketing-contracts.ts:1262`.
- Sale gates: `value-added-processing.ts:442-572`; post-harvest shelf life
  `postharvest.ts:650-730`; zero-lot cleanup `engine/crop-quality.ts:1591`.
- Power export once keys: `src/farmbench/engine/power-system.ts:596-700`.

## What was not verified

- No dispatcher probe and no fixed-seed run: source-only batch, so runtime
  behaviour is **not re-probed**.
- No full test suite and no `lat check`.
- The exact lot-value vs ledger delta after a post-harvest pass was not
  executed; OF-02 is derived from the arithmetic in the source.
- Season profitability of the enterprises was not assessed.

## Queries and reads used

- `read` of the four engine files above (targeted ranges), their tool registry
  files, `markets.ts:940-1070`, `tools/registry/markets.ts:200-260`,
  `market-channels.ts:840-890`, `community.ts:430-460`,
  `power-system.ts:590-700`, `crop-quality.ts:1218-1420`, `1591`,
  `state/invariants-foundation.ts:140-170`.
- `grep` for `processValueAddedBatch|processHarvestLot|applyDigestate|convertFieldToEnergy`,
  `consumeInventoryQuantity`, `EXPIRED_PRODUCT`, `gradedLotSaleGate|finishedGoodSaleGate`,
  `quantity: 0`, `settlePowerExport|powerExport`, `DIGESTATE_PRODUCT_ID`,
  `rawInputProductId`, `lastDigestateDay`.
- `lat.md` reads: `crop-operations.md` (value-added, post-harvest, hauling),
  `enterprise-economics.md` (diversified), `simulation.md`, `state-seams.md`,
  plus targeted greps across all documented `lat.md` files.

## Evidence summary

| Claim | Evidence | Class |
|---|---|---|
| Every named helper has a live tool caller | stages 2-5 tables | source-verified |
| Full consumption removes the lot | `storage-logistics.ts:906-908` | source-verified |
| Output cannot be re-processed | `value-added-processing.ts:248-256`, `748-757` | source-verified |
| Settlements are once-keyed | `diversified-enterprises.ts:855-950`, `1214-1255` | source-verified |
| Energy conversion ignores zone/perennial stands | `diversified-enterprises.ts:645-651` | source-verified |
| Trim loss is unposted | `postharvest.ts:538-620` | source-verified (derived) |
| Graded gate missing at elevator | `tools/registry/markets.ts:228` vs `value-added-processing.ts:442-470` | source-verified |
| Season-level evidence | not run | runtime not re-probed |
