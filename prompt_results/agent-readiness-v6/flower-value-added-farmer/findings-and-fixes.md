# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/scenario-prompts/97-flower-value-added-farmer.md`.

Audit record: seed `1` (not executed) · ruleset `realism_v1` · opening `standard` · active domains
`farm`, `livestock`, `machinery`, `storage` · horizon 365 d × 4 phases · evidence class `source-verified` only ·
runtime: not re-probed.

Severity: **Critical** (core-loop blocker / state corruption / harness crash / money mint) ·
**High** (advertised capability dead / materially misleading / economically exploitable / major
compliance gap) · **Medium** (partial mechanic / hidden state / material agent friction) ·
**Low** (localized schema/doc/helper drift).

## Summary

| Id | Severity | Status | Where | One-line finding |
|---|---|---|---|---|
| VA-11 | High | Open | `market-channels.ts#sell_direct`, `direct-channels.ts#channelSaleUnit` | The flower direct channels reject kg `processed_*` lots because their `capacity_unit` is `bunch` |
| VA-04 | Medium | Half-resolved | `value-added-processing.ts`, `observe-alerts.ts#valueAddedObservation` | Packaging is a boolean + flat 3 c/kg charge; no packaging state, catalog or observation exposure |
| VA-06 | Medium | Open | `value-added-processing.ts#PROCESSING_LINES`, catalog products | Finished-good prices are in-code; no catalog `processed_*` product rows |
| VA-12 | Medium | Open | `value-added-processing.ts#finishedShelfLifeMultiplier` | Cold-chain shelf-life extension is unreachable for a processed lot (no path stamps `storageStructureId`) |
| VA-13 | Low | Open | `market-channels.ts` `sell_direct` finished-good block | `EXPIRED_PRODUCT` refusal names `get_food_safety_status` instead of `dispose_expired_finished_good` |
| VA-14 | Low | Open | `value-added-processing.ts#disposeExpiredFinishedGood` | Expired lot cannot be disposed until Night sets `batch.spoiled` |
| VA-15 | Low | Open | `profit-opportunities.ts` | `value_added_batch` text requires a raw lot but availability only checks for a line |
| VA-16 | Low | Open | `grade-discounts.ts`, `tools/registry/value-added-processing.ts#get_value_added_status` | Missing `bouquet`/`wreath`/`dried` grade entries; `expectedRevenueCents` omits the flower grade haircut |
| VA-17 | Low | Open | `tools/registry/markets-specialty.ts#sample_lot` | Sampling is specialty-programme only; a finished flower lot gets `UNKNOWN_PROGRAMME` |
| F-01 | Low | Open | `engine/state/nav.ts#detailedNavSync` | Exported helper has no production caller (tests only) |

## Details

### VA-11 (High, Open) — Flower direct channels cannot settle finished flower goods

- **What**: `sell_direct` resolves `saleUnit = channelSaleUnit(channel, crop)`. For
  `florist_direct` and `flower_cull` the catalog channel declares `capacity_unit: 'bunch'`, so
  `saleUnit` is `'bunch'` regardless of `crop`. `expectedUnit = saleUnit` then filters
  `matchingLots` to `candidate.unit === 'bunch'`, which excludes the kg-denominated
  `processed_bouquet`/`processed_wreath`/`processed_dried_flowers` lots. An unnamed call returns
  `INSUFFICIENT_INVENTORY`; a named lot returns `UNIT_MISMATCH`.
- **Why it matters**: observations (`valueAddedAlerts`, `get_value_added_status`) and the channel
  docs point the agent at the direct channel; the natural flower outlet refuses the finished
  product. Today the only working direct path is a generic food channel
  (e.g. `direct_local`/`food_hub`) via the `finishedPrice !== undefined && channel_type === 'direct'`
  bypass.
- **Fix**: `src/farmbench/engine/direct-channels.ts#channelSaleUnit` — when
  `finishedGoodPriceCentsPerKg`-style `crop.startsWith('processed_')` (it already returns `'kg'`
  for processed ids), the channel's `capacity_unit` should not override it for processed goods:
  check `crop.startsWith('processed_')` before `channel.capacity_unit` (or add
  `unit_by_crop` entries for the `processed_*` ids in `src/farmbench/catalog/data/markets/markets.json`).
  Then confirm `sell_direct`'s `expectedUnit` and `directCapacityRemaining` read the same `kg`
  unit.
- **Positive regression**: build a flower line, process a bunch lot to `processed_bouquet`, then
  `sell_direct{channel:'florist_direct', crop:'processed_bouquet', quantity:...}` returns `OK`
  and posts cash equal to the grade-adjusted register × premium (minus labour).
- **Negative regression**: a `processed_bouquet` lot remains blocked (`EXPIRED_PRODUCT`) when
  spoiled; a non-finished grain lot on `florist_direct` still returns `UNIT_MISMATCH`.

### VA-04 (Medium, Half-resolved) — Packaging is a label, not state

- **What**: `processValueAddedBatch(..., packaged = false)` reads the tool's `packaged` arg
  (`tools/registry/value-added-processing.ts:154`), charges `PACKAGING_COST_CENTS_PER_KG = 3`
  per consumed kg, adds `PACKAGED_SHELF_LIFE_BONUS_DAYS = 7` to the batch shelf life, and writes
  `batch.packagingState = { packaged, costCents }`. There is no packaging inventory, no catalog
  packaging product/material, no per-product packaging rule, and `valueAddedObservation` /
  `finishedLots` do not expose the flag. `get_value_added_status` exposes it only by spreading
  the raw batch record (`packagingCostCents`).
- **Fix**: add a packaging seam in `src/farmbench/engine/value-added-processing.ts`
  (`PROCESSING_LINES` packaging spec, a packaging material cost drawn from a catalog row) and
  surface it in `src/farmbench/engine/observe-alerts.ts#valueAddedObservation` (batches and
  finishedLots) and in `get_value_added_status.finishedLots`.
- **Positive regression**: a packaged batch shows `packaged: true` in
  `get_observation.valueAdded` and in `get_value_added_status.finishedLots`, carries +7 days
  effective shelf life, and its packaging cost is booked; an unpackaged batch does not.
- **Negative regression**: an unknown packaging material / zero-stock packaging must refuse the
  batch before any ledger posting (once the material seam exists).

### VA-06 (Medium, Open) — Finished-good prices live in code with no catalog rows

- **What**: `PROCESSING_LINES[kind].salePriceCentsPerKg` is the only price authority;
  `finishedGoodPriceCentsPerKg` slices `processed_<kind>` and reads it. There are no
  `processed_*` rows in `src/farmbench/catalog/data/products/*` (confirmed by search), so price
  profiles, forecasts, and downstream catalog-driven surfaces cannot see finished goods.
- **Fix**: add catalog product rows for `processed_bouquet`, `processed_wreath`,
  `processed_dried_flowers` (plus the other `processed_*` kinds) in
  `src/farmbench/catalog/data/products/` with `base_price` in `kg`, then have
  `finishedGoodPriceCentsPerKg` read the catalog (fallback to the provisional band only when the
  catalog is unavailable).
- **Positive regression**: `get_input_market`/quote reads see the finished good at its catalog
  price; `finishedGoodPriceCentsPerKg('processed_bouquet')` equals the catalog row.
- **Negative regression**: an unknown `processed_foo` returns `UNKNOWN_PRODUCT` at both
  `sell_product` and `sell_direct`.

### VA-12 (Medium, Open) — Finished-good cold-chain shelf-life extension is unreachable

- **What**: `finishedShelfLifeMultiplier` multiplies the batch shelf life when
  `lot.storageStructureId` resolves to a structure with `holdingTempC` (1.5× ≤7 °C, 1.2× ≤12 °C).
  No public path ever assigns `storageStructureId` to a `processed_*` lot: `processValueAddedBatch`
  does not stamp it, `store_grain` and `manage_storage move` require `capacityUnit === 'bu'`, and
  `hold_flowers` requires `lot.unit === FLOWER_SALE_UNIT` (bunch). So the multiplier is always 1
  in a real run.
- **Fix**: in `processValueAddedBatch`, stamp `storageStructureId` of a serviceable flower cooler
  when the source lot was held/cooled, or add a finished-goods cold-hold action with a published
  `kg/day` cooler capacity; keep `finishedShelfLifeMultiplier` as the single read.
- **Positive regression**: two identical batches, one attached to a 2–5 °C cooler and one
  unheld, get 1.5× vs 1× `effectiveShelfLifeDays`; only the cooled one survives a given Night.
- **Negative regression**: a failed cooler (`condition <= STRUCTURE_FAILED_CONDITION_PCT`)
  gives the 1× base life, not the bonus.

### VA-13 (Low, Open) — Wrong `enablingTool` on `sell_direct` finished-good refusals

- **What**: in `src/farmbench/tools/registry/market-channels.ts` (around lines 922–928), the
  finished-good block returns `enablingTool: block === 'EXPIRED_PRODUCT' ? 'get_food_safety_status'
  : 'process_value_added_batch'`. For `EXPIRED_PRODUCT` the repair is
  `dispose_expired_finished_good`; for `TRACEABILITY_INCOMPLETE` it is `get_lot_provenance`/
  `record_chain_audit`.
- **Fix**: map `EXPIRED_PRODUCT → dispose_expired_finished_good`, `TRACEABILITY_INCOMPLETE →
  get_lot_provenance`, `WITHDRAWAL_ACTIVE → get_food_safety_status`.
- **Positive regression**: a spoiled finished lot sold through `sell_direct` returns a refusal
  whose `enablingTool` resolves to a registered tool that clears the block.
- **Negative regression**: the refusal remains non-destructive (no cash, lot retained).

### VA-14 (Low, Open) — Disposal refuses an expired-but-unmarked batch

- **What**: `sell` and status gates mark a batch expired as soon as `now >= expiry`, but
  `disposeExpiredFinishedGood` requires `batch.spoiled === true`, which is only set by the Night
  pass. On the expiry day before Night, the agent is told to dispose and then gets
  `PRECONDITION_FAILED`. `disposeExpiredGradedLot` (post-harvest) does not have this asymmetry.
- **Fix**: in `src/farmbench/engine/value-added-processing.ts#disposeExpiredFinishedGood`, accept
  a batch whose effective expiry ordinal has passed (`expiredAtOrdinal(batch) <= now`), or align
  all gates to the same `spoiled` predicate.
- **Positive regression**: dispose succeeds on the expiry day pre-Night, posting the once-keyed
  disposal; a second call refuses.
- **Negative regression**: an unexpired, unspoiled batch still refuses with `PRECONDITION_FAILED`.

### VA-15 (Low, Open) — Profit-opportunity text/availability mismatch

- **What**: `PROFIT_OPPORTUNITIES` row `value_added_batch` says it requires "an owned processing
  line and a raw kg lot", but `opportunityAvailable` only checks
  `valueAdded.lines.length > 0`. It also says "raw kg lot" although flower raw lots are bunched.
- **Fix**: in `src/farmbench/engine/profit-opportunities.ts`, check for a matching raw input lot
  (kg or flower bunch) and update the text.
- **Positive regression**: a farm with a line and no raw lot does not advertise the lever; adding
  a matching raw lot does.
- **Negative regression**: an unrelated crop lot (e.g. corn) does not satisfy the check.

### VA-16 (Low, Open) — Grade table gaps and gross expected revenue

- **What**: `GRADE_DISCOUNTS` contains `florist_a/b/c` and `cull` but not the processing profile
  grades `bouquet`, `wreath`, `dried`. A finished flower lot whose source had no grade falls back
  to the profile grade and takes the 5% unknown-grade default. Also
  `get_value_added_status.finishedLots.expectedRevenueCents` computes
  `round(registerPriceCentsPerKg × quantity)` without the flower grade haircut, overstating the
  expected revenue for `florist_b`/`florist_c` lots.
- **Fix**: add par entries for `bouquet`/`wreath`/`dried` to `GRADE_DISCOUNTS`; in
  `get_value_added_status`, price `expectedRevenueCents` through the same grade-adjusted quote
  the outlets use.
- **Positive regression**: `expectedRevenueCents` matches the actual quote for each grade; an
  unknown grade still takes the 5% default.
- **Negative regression**: a `florist_a` lot is unchanged by the new table entries.

### VA-17 (Low, Open) — `sample_lot` has no flower path

- **What**: `sample_lot` (`market-specialty.ts:632`) requires `knownProgramme(programmeId)`.
  A flower raw lot or `processed_bouquet` has no specialty programme, so it returns
  `UNKNOWN_PROGRAMME`.
- **Fix**: allow a flower lot to be sampled against a flower identity/grading check (or document
  `sample_lot` as specialty-only and use `get_lot_provenance` for flowers).
- **Positive regression**: sampling a flower lot returns its `traceabilityLotId` and flower
  quality, not `UNKNOWN_PROGRAMME`.
- **Negative regression**: sampling an unknown lot still returns `UNKNOWN_LOT`.

### F-01 (Low, Open) — `detailedNavSync` has no production caller

- **What**: `src/farmbench/engine/state/nav.ts:95` exports `detailedNavSync`, which delegates to
  `computeDetailedNav`. The only references in the repository are tests
  (`tests/unit/runner/zone-tools.test.ts`, `tests/unit/runner/agent-i-observability.test.ts`);
  no dispatcher or engine caller uses it.
- **Fix**: either wire it into a provider-facing read (e.g. `get_nav_breakdown` or
  `get_value_added_status`) or drop it from the public surface/docs.
- **Positive regression**: a provider-visible read returns the per-zone/per-lot NAV breakdown.
- **Negative regression**: a read-only helper that no caller uses must not be counted as a live
  loop (per the "no live caller" rule).

## Re-verified resolved (do not re-report)

| Id | Resolution verified in current source | Evidence |
|---|---|---|
| VA-05 | `getLotProvenance` resolves `processedFromLotId` → raw lot (`rawBunchLotId`/`rawBunch`, `flowerQuality`) | `src/farmbench/tools/registry/quotes.ts:654`, `value-added-processing.ts:1210` |
| AUD-03 | `buyerStandingBlock` runs before pricing in `sellFinishedGoodLot` | `src/farmbench/tools/registry/markets.ts:192` |
| AUD-02 | `floweringHeatGroup` routes `isFlowerCropId` into `FLOWERING_HEAT_RULES`; both flower crops have heat rules | `src/farmbench/engine/crop-zones.ts:1890`, `timing-curves.ts:657,666`, `flower-quality.ts:57` |

## Notes

- No source, test, catalog, config or `lat.md/` file was modified.
- No fixed-seed dispatcher probe was executed (no operator authorization); every "works" claim above
  is `source-verified` unless labelled otherwise.

## Implementation status

Remediated on 2026-12-31 against the current tree. Harness: `bun test` (targeted file) and
`bunx biome check`. No fixed-seed 365-day run was executed.

| Id | Severity | Status | Files and symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| VA-11 | High | Implemented and verified | `src/farmbench/engine/direct-channels.ts#channelSaleUnit` (processed_→kg first); `src/farmbench/tools/registry/market-channels.ts` (cooling and ornamental/bushel exemptions for kg finished goods; unknown `processed_*` → `UNKNOWN_PRODUCT`); `src/farmbench/engine/state/invariants.ts` (processed lot fractional qty); `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`; `src/farmbench/engine/markets.ts#assertSaleAmounts`/`sellSpotLot` (fractional processed kg) | `tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts` — "sell_direct on florist_direct accepts a processed_bouquet lot" (pass); "a raw grain lot on florist_direct still fails the unit gate" (pass) | Flower direct channels now settle kg `processed_*` lots; raw bunch cooling gate applies only to bunch lots; fractional processed kg sales/consumption are legal while grain quantities remain integral |
| VA-04 | Medium | Implemented and verified | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`packagingMaterialId`), `#processValueAddedBatch` (catalog cost parameter, `packagingState.materialId`), `#VALUE_ADDED_PACKAGING_MATERIAL_ID`, `#PACKAGING_COST_CENTS_PER_KG`; `src/farmbench/tools/registry/value-added-processing.ts` (material lookup, unknown material refusal, observation/status exposure); `src/farmbench/engine/observe-alerts.ts#valueAddedObservation`; `src/farmbench/catalog/data/products/packaging.json`, `manifest.json`, `src/farmbench/catalog/products.ts#ProductCategorySchema`; `src/farmbench/tools/input-schema-fallbacks.ts` | `tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts` — "packaged and unpackaged batches report their flag and cost" (pass); "an unknown packaging material refuses before any ledger posting" (pass); `tests/shelf-life-schema.test.ts` (pass) | Packaged batches charge the catalog packaging row (3 c/kg), expose `packaged` in observation and status, and reject an unknown material before any ledger posting |
| VA-06 | Medium | Implemented and verified | `src/farmbench/catalog/data/markets/markets.json` (`processed_goods` rows for all 8 lines incl. `processed_bouquet`/`processed_wreath`/`processed_dried_flowers`), `src/farmbench/catalog/schemas.ts#ProcessedGoodPriceSchema`/`MarketCatalogSchema`, `src/farmbench/catalog/markets.ts`; `src/farmbench/engine/value-added-processing.ts#FinishedGoodPriceCatalog`/`finishedGoodPriceCentsPerKg` (catalog lookup, register fallback); `src/farmbench/tools/registry/market-channels.ts`, `markets.ts`, `value-added-processing.ts` | `tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts` — "the market catalog carries a processed_bouquet row used by pricing" (pass); "an unknown processed product fails closed at sell_product and sell_direct" (pass) | Finished-good prices are catalog-backed in the market catalog; the in-code register remains as fallback when no catalog is supplied |
| VA-12 | Medium | Implemented and verified | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (stamps `coldHoldingStructureId` from a serviceable cooled source), `#finishedShelfLifeMultiplier` (reads cold-holding stamp); `src/farmbench/engine/state/storage-state.ts#InventoryLotState` (`coldHoldingStructureId`) | `tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts` — "a cooled source batch inherits the cooler and gets the 1.5x life" (pass: 15 vs 10 days); "a failed cooler does not grant the bonus" (pass) | Finished goods inherit the raw lot's cold-holding structure without violating the bunch-capacity storage assignment invariant |
| VA-13 | Low | Implemented and verified | `src/farmbench/tools/registry/market-channels.ts` finished-good refusal `enablingTool` map (`EXPIRED_PRODUCT→dispose_expired_finished_good`, `TRACEABILITY_INCOMPLETE→get_lot_provenance`, `WITHDRAWAL_ACTIVE→get_food_safety_status`) | `tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts` — "an expired finished lot refuses sell_direct naming dispose_expired_finished_good" (pass) | Refusals now point at the tool that clears the block |
| VA-14 | Low | Implemented and verified | `src/farmbench/engine/value-added-processing.ts#disposeExpiredFinishedGood` accepts a batch at/past its effective expiry ordinal | `tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts` — "dispose_expired_finished_good succeeds on the expiry day before Night" (pass); "an unexpired unspoiled batch still refuses disposal" (pass) | Expiry-day disposal no longer waits for the Night `spoiled` stamp |
| VA-15 | Low | Implemented and verified | `src/farmbench/engine/profit-opportunities.ts` (`valueAddedRawInputAvailable`, `value_added_batch` requires text and availability case) | `tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts` — "the lever needs a matching raw lot, not just a line" (pass) | The lever is advertised only when an owned line has a matching raw lot |
| VA-16 | Low | Implemented and verified | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (+`bouquet`/`wreath`/`dried` par entries); `src/farmbench/tools/registry/value-added-processing.ts` `get_value_added_status.finishedLots` (grade-adjusted `salePriceCentsPerKg`/`expectedRevenueCents`, `registerPriceCentsPerKg`, `expectedRevenueBasis: 'grade_adjusted_quote'`) | `tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts` — "flower processing grades stay at par" (pass); "expectedRevenueCents applies the persisted florist grade haircut" (pass) | Status revenue now matches the outlet quote for florist_b/c lots |
| VA-17 | Low | Implemented and verified | `src/farmbench/tools/registry/markets-specialty.ts#sample_lot` falls back to `FLORIST_PROGRAMME_ID` for flower/processed flower lots and returns `traceabilityLotId` + `flowerQuality` | `tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts` — "sampling a processed flower lot returns traceability and quality" (pass); "sampling an unknown lot still returns UNKNOWN_LOT" (pass) | A flower lot with no specialty programme can be sampled without `UNKNOWN_PROGRAMME` |
| F-01 | Low | Implemented and verified | `src/farmbench/tools/registry/observability.ts#getNavBreakdown` calls `src/farmbench/engine/state/nav.ts#detailedNavSync` and merges its detailed breakdown | `tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts` — "the NAV readout returns the detailed per-lot lines" (pass) | `detailedNavSync` is now a live production read path, not test-only |

### Additional correctness fixes in the same scope

- `src/farmbench/engine/state/invariants.ts` now permits finite fractional quantities for
  `processed_*` inventory lots (the engine quantises kg to 1/1000); without this the flower
  bunch→kg process flow raised `INVARIANT_VIOLATION`.
- `src/farmbench/engine/markets.ts#assertSaleAmounts` and
  `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` accept fractional
  quantities only for `processed_*` goods, so a fractional kg bouquet can settle and be consumed.
- `src/farmbench/tools/registry/market-channels.ts` applies the raw-bunch cooler gate only to
  `unit === 'bunch'` flower lots and exempts finished kg goods from the ornamental bushel-only
  gate, otherwise the florist direct outlet remained unreachable.
- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` now includes `priceCentsPerKg`,
  `pricePerKg` and `unitPriceCents`, and `src/farmbench/tools/input-schema-fallbacks.ts` admits
  caller price attestations on `sell_product` too, so those ignored price keys are schema-valid
  instead of rejected as additional properties.

### Verification commands

- `bun test tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts` — **17 pass, 0 fail**.
- `bun test tests/shelf-life-schema.test.ts tests/unit/engine/enh-bouquet-grade.test.ts` — **5 pass, 0 fail**.
- `bunx biome check` on all touched files — **0 errors, 25 warnings** (pre-existing warnings only).
- `bunx lat check` — no errors in the edited `lat.md/crop-operations.md` or
  `lat.md/marketing-channels.md` sections; repo-wide pre-existing errors remain (285 reported
  before remediation's own clean edits; the only match in our edited files was an unrelated
  pre-existing broken link at `lat.md/crop-operations.md:25`).
