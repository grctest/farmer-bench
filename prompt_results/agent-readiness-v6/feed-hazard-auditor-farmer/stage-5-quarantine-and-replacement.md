# Stage 5 - Quarantine and replacement

Goal: demonstrate the public recovery path and determine whether a real
lot-quarantine/hold/disposal action exists.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Partial | `manage_feed_safety` is dispatched (`registry-livestock-followups.ts:1547`) but omitted from the `manage_livestock` description (`livestock.ts:91`) |
| Reachable | Pass | `manage_livestock action=manage_feed_safety` with `inventoryLotId` and `action`/`feedSafetyAction` |
| Executed | Pass | `feedSafetyFollowup` handles `sample`, `hold`, `release`, `dispose`, `replace` (`:1244-1400`) |
| Effective | Pass | `hold` sets `quarantined` and `hazardAssay`; `dispose` removes the lot and posts inventory/feed; `replace` merges only clean same-product lots |
| Observable/recoverable | Partial | `sample` returns assay/quarantine; no alert for a held lot |
| Settled/durable | Pass | Quarantine flags persist on the lot |
| Repeatable/economical | Pass | Held lot cannot be fed (`FEED_HOLD`, `registry-livestock.ts:557-567`) |

## Trace

- Tool/schema: `manage_livestock action=manage_feed_safety`, `inventoryLotId`,
  `action`/`verb`/`feedSafetyAction`, `replacementLotId`.
- Handler: `feedSafetyFollowup` (`registry-livestock-followups.ts:1239-1400`).
- Engine mutation: `hold`/`release` mutate `quarantined`; `dispose` splices
  the lot and posts `inventory` debit / `feed` credit (`:1288-1323`);
  `replace` merges quantities and rejects merging a held/contaminated lot
  into a clean replacement (`:1358-1372`).
- Feed gate: `isLotQuarantined` -> `FEED_HOLD` with
  `action: 'manage_feed_safety'` (`registry-livestock.ts:557-567`).
- Persisted state: inventory lot flags and quantities.
- Source symbols: `src/farmbench/tools/livestock/registry-livestock-followups.ts#feedSafetyFollowup`,
  `src/farmbench/engine/livestock-depth.ts#isLotQuarantined`.
- Evidence class: source-verified.

## Notes

- A physical hold does exist (`hold`), so the persona is not reduced to
  notices. The `release` action is free and can clear a hold, but the feed
  handler still refuses a contaminated assay unless `allowHazard` is set, so
  release alone does not bypass the refusal.
