# Stage 5 - Alternatives

**Verdict: Executed and Effective in source for beneficials; mechanical weeding costs are priced through the work-order path.**

`release_beneficials` refuses an incompatible crop before charging, caps active releases per field, consumes a persisted input lot when present, posts the per-acre purchase, and stores a bounded release with a persistence window. A broad-spectrum insecticide removes current-year active releases at spray completion. Mechanical weeding is a normal `weed` work order whose tool choice prices weeder/hoe/herbicide per acre with distinct labour hours, and completion reduces the weed seedbank.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `release_beneficials` | `src/farmbench/tools/registry/` beneficial entry → `releaseBeneficials` (`beneficials.ts:133`) | source-verified |
| Exposed | `start_work_order operation=weed` | `scheduler.ts:325-370` → `createOperationWorkOrder` (`registry-work-orders.ts`) | source-verified |
| Reachable | crop/pest compatibility | `beneficialTargetsCrop` (`beneficials.ts:329-337`), `INCOMPATIBLE_BENEFICIAL` (`:151-153`) | source-verified |
| Reachable | cash and inventory | `INSUFFICIENT_FUNDS` (`:177-179`), `INSUFFICIENT_INVENTORY` (`:166-175`) | source-verified |
| Executed | release ledger + record | `beneficials.ts:180-215` | source-verified |
| Effective | suppression of named guild | `beneficialSuppression` (`:360-383`), `MIN_SUPPRESSION = 0.4` (`:66`) | source-verified |
| Effective | expiry and winter kill | `untilDay` capped at 365 (`:186-192`), `isActiveBeneficialRelease` | source-verified |
| Effective | spray disruption | broad-spectrum insecticide filter (`crop-operations.ts:1100-1122`) |
| Effective | tool economics | `WEED_TOOL_ECONOMICS` 800/1,400/2,800 cents per acre, 0.4/0.6/0.1 h (`application-constraints.ts`, documented in `lat.md/compliance-trade.md`) | source-verified (constant), completion charges not re-derived |
| Effective | seedbank mutation | weed completion reduces `field.weedSeedbank` (`crop-operations.ts` weed path) | source-verified (path exists) |
| Observable | active release view | `activeBeneficialReleaseView` (`beneficials.ts:...`) published by `scout_field` (`field-work.ts:991-994`) | source-verified |
| Settled | purchase posts crop_protection/cash | `postLedgerEntry` (`beneficials.ts:192-205`) | source-verified |
| Repeatable | cap counts active releases only | `active.length >= MAX_BENEFICIAL_RELEASES_PER_FIELD` (`:158-161`) | source-verified |
| Runtime | a release plus weed pass | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Incompatible release refused before cash | `beneficialTargetsCrop` before ledger (`beneficials.ts:150-153`, `:180`) | source-verified |
| Release ids are unique across fields | `uniqueBeneficialReleaseId(taken)` (`:183-189`) | source-verified |
| Persistence is bounded by the year | `untilDay = min(365, day + persistenceDays)` (`:186-192`) | source-verified |
| Spray kills current-year active releases | `crop-operations.ts:1100-1122` | source-verified |
| Suppression has a floor so one release is meaningful | `MIN_SUPPRESSION` (`:66`, `:302`, `:382`) | source-verified |

## Gaps

- None established beyond the shared zone-scope issue (IPM-02), which also affects beneficial target matching through `fieldPestSuppression`.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
