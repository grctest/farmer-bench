# Stage 2 - Profile

Does `produceHoldingProfileForCrop` select the right decay curve from the catalog rather than a caller label?

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | The resolver is exported and used by both the tool and Night pass. |
| Reachable | Yes | Persisted lots carry a crop id. |
| Executed | Source-verified | `src/farmbench/engine/crop-quality.ts:1368-1371`; `src/farmbench/tools/registry/storage.ts:2524`. |
| Effective | Yes | Selection is by `candidate.crop_id === cropId && handling_class === 'produce'`. |
| Observable/recoverable | Yes | A missing profile returns `NON_PRODUCE_CROP` at the tool. |
| Settled/durable | Yes | The resolved profile drives the persisted loss. |
| Repeatable/economical | Yes | Pure lookup, no cost. |

## Per-stage trace

- **Tool/schema:** no direct profile tool; `hold_produce` and the Night pass use it.
- **Registration/availability:** `produceHoldingProfileForCrop` is an engine helper.
- **Handler:** `produceHoldingProfileForCrop` (`src/farmbench/engine/crop-quality.ts:714`).
- **Engine mutation:** none; it returns the catalog profile.
- **Scheduler/Night caller:** `advanceStoredCropQuality` calls it for `handlingClass === 'produce'` (`src/farmbench/engine/crop-quality.ts:1367`).
- **Persisted state/invariants:** the lot's `storageQuality.cropId` or `productId` is the lookup key; a caller cannot pass a different crop label to the Night path.
- **Observation/alert:** an unknown profile leaves the lot unchanged at Night and is refused as `NON_PRODUCE_CROP` by `hold_produce`.
- **Ledger/NAV:** none in this stage.
- **Source symbols:** `produceHoldingProfileForCrop`; `ProduceHoldingProfile`.
- **Evidence class:** source-verified.

## What works

The profile is catalog-backed and keyed to persisted lot identity. The same resolver is used at the action surface and at settlement, so a tool preview cannot select a different curve from the one the Night pass uses.
