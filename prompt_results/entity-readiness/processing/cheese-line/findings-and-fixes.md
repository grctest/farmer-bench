# Findings and fixes

Re-derived on 2026-12-29 from the current tree for the `cheese` line. Evidence class
`source-verified` for every finding; no runtime probe was executed.

Severity legend — Critical: core-loop blocker, state corruption, harness crash or money mint.
High: advertised capability dead, materially misleading, economically exploitable or major
compliance gap. Medium: partial mechanic, hidden state or material agent friction. Low:
localized schema/document/helper drift.

| Id | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | Medium | `process_value_added_batch` has no persisted idempotency key (CL-05). A retry in a later round without a dispatcher `callId` re-executes from the remaining raw lot. | `src/farmbench/runner/dispatcher.ts#idempotencyKey` (`native:${session.roundsUsed}:${digest}`); `ProcessingBatchState` has no client key |
| F-02 | Medium | `sell_product` cannot select which finished lot to sell (CL-06); it picks the first gate-clean lot with enough quantity. | `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` lot selection |
| F-03 | Medium | The finished cheese lot takes the line's static grade unless the raw grade multiplier is <1, and the finished price ignores the finished grade (CL-04). | `value-added-processing.ts#processValueAddedBatch` `finishedGrade`; `finishedGoodPriceCentsPerKg` flat 8,500 |
| F-04 | Medium | A direct-channel sale whose requested quantity spans two cheese lots fails with a generic `INVALID_SALE` (caught `RangeError`) instead of a typed refusal. | `src/farmbench/tools/registry/market-channels.ts#sell_direct` lot resolution + `catch (error)` |
| F-05 | Low | `build_processing_line`, `process_value_added_batch`, `dispose_expired_finished_good` and `decommission_processing_line` have no required-argument alternatives, so an empty call reaches the handler. | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` has no entries for them |
| F-06 | Low | Milk grade labels collide with the canonical discount table: `standard` = 0.28; `premium`/`utility` fall to the 0.05 unknown default, inverting quality ordering. | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`; `value-added-processing.ts#processValueAddedBatch` `gradeMultiplier(source.grade)` |
| F-07 | Low | `assertValueAddedState` does not cross-check line↔structure, batch↔output lot, or duplicate line kinds. | `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState` |
| F-08 | Low | `finishedGoodSaleGate` recomputes the expiry ordinal with a literal `365` instead of `DAYS_PER_CROP_YEAR`. | `src/farmbench/engine/value-added-processing.ts` `finishedGoodSaleGate` |
| E-01 | Medium (economic) | Cheese economics are marginal: ~2,773¢/day / ~1.01M¢/yr at 100% utilisation against 9M capital (~11.2%/yr, ~8.9-year payback), consuming 90% of the Standard opening cash. | stage 9 source arithmetic |

---

## F-01 — No persisted idempotency key on `process_value_added_batch` (Medium)

**Where**: `src/farmbench/runner/dispatcher.ts#idempotencyKey` and
`src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`
(batch record) plus `src/farmbench/tools/registry/value-added-processing.ts` (schema).

**Behavior**: with an explicit `callId`, the dispatcher caches the envelope
(`content:${callId}:${digest}`) and a replay is a no-op. Without a `callId` the cache key is
`native:${session.roundsUsed}:${digest}`, so a retry in the next round produces a new key and
runs the handler again; a second batch can be minted from the remaining raw milk (bounded by
inventory and the 120 kg/day capacity, so this is a duplicate-lot defect, not a money mint).

**Fix**: accept an optional `requestId` (or `idempotencyKey`) on the tool, persist it on
`ProcessingBatchState`, and in `processValueAddedBatch` return the existing batch when the same
key is presented; alternatively dedupe on
`(lineId, lotId, producedYearIndex, producedDay, source quantity)` after the lot is resolved.
Expose `requestId` in the tool schema (`valueAddedToolEntries`).

**Regression**:
- Positive: two identical calls with the same `requestId` return the same `VAL-BATCH-…` id,
  one ledger posting, one raw draw.
- Negative: two calls with the same `requestId` and a different `lotId` return
  `VALIDATION_ERROR`/`CALL_ID_CONFLICT` and do not mint a batch.

## F-02 — `sell_product` has no lot selector (Medium)

**Where**: `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (lot selection) and
the finished-good branch in `sell_product`.

**Behavior**: `lot = saleableLots.find(candidate => candidate.quantity >= quantity - 1e-9) ??
saleableLots[0] ?? lots[0]`. A caller `lotId` is ignored. With several cheese batches (e.g. an
older and a newer one) the agent cannot choose which is sold, so it cannot preferentially clear
old stock through this outlet. `sell_direct` does accept `lotId`; only `sell_product` does not.

**Fix**: parse `lotId`/`lot_id` in the finished-good branch, resolve it against
`state.inventory` for that `processed_*` product and pass the resolved lot to
`sellFinishedGoodLot`; keep the existing FIFO fallback only when no lot is named.

**Regression**:
- Positive: two cheese lots (old, new); `sell_product product=processed_cheese lotId=<old>`
  removes the old lot only.
- Negative: `lotId` of an expired/pledged/unknown lot returns `EXPIRED_PRODUCT` /
  `SALE_REQUIRES_LIEN_RELEASE` / `NO_SUCH_LOT` and no other lot is touched.

## F-03 — Finished grade not derived from source quality; price ignores it (Medium)

**Where**: `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`
(`finishedGrade`, `sourceGradeFactor`); `finishedGoodPriceCentsPerKg`;
`src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (non-flower grade-blind price);
`src/farmbench/tools/registry/market-channels.ts#sell_direct` (no grade passed for processed
goods).

**Behavior**: the finished lot label is the raw grade only when `gradeMultiplier(source.grade)`
< 1, else the static `artisan`; at settlement the 8,500 register price is flat, so a premium
milk batch and a utility milk batch realise the same revenue while their book values differ.

**Fix**: persist a `finishedQualityFactor` (or a finished-good grade ladder) derived from the
source quality, and price it in one place (either extend `finishedGoodPriceCentsPerKg` with a
lot-aware variant or feed the persisted finished grade into `settledLotPriceCents` for
`processed_*` goods). Do not accept a caller grade.

**Regression**:
- Positive: at equal day and quantity, cheese made from premium milk settles above cheese made
  from utility milk.
- Negative: a caller `grade: 'artisan'` key cannot raise a standard-grade batch price.

## F-04 — Direct sale spanning two lots returns a generic `INVALID_SALE` (Medium)

**Where**: `src/farmbench/tools/registry/market-channels.ts#sell_direct` (eligible-lot
selection and the `catch` around `sellSpotLot`).

**Behavior**: `lot = requestedLot ?? eligibleLots[0]`; `sellSpotLot` throws `RangeError` when
`lot.quantity < quantity`; the catch returns `INVALID_SALE` with only a message string. The
requested quantity may be perfectly available across two cheese lots.

**Fix**: for processed lots, either pick a lot whose quantity covers the request, or net the
sale across eligible lots and settle each; if total stock is insufficient, return a typed
`INSUFFICIENT_LOT_QUANTITY` with `lotId`, `available`, `totalAvailable` and
`enablingTool: 'sell_product'`.

**Regression**:
- Positive: sell 20 kg cheese across a 10 kg and a 15 kg lot succeeds (or returns a typed
  per-lot settlement plan).
- Negative: sell 30 kg with 25 kg total returns the typed refusal and leaves both lots intact.

## F-05 — Missing required-argument alternatives (Low)

**Where**: `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`.

**Fix**: add:
`build_processing_line: [['kind', 'lineKind']]`,
`process_value_added_batch: [['lineId', 'line_id'], ['lotId', 'lot_id']]`,
`dispose_expired_finished_good: [['lotId', 'lot_id']]`,
`decommission_processing_line: [['lineId', 'line_id']]`.

**Regression**:
- Positive: an empty `process_value_added_batch` returns `VALIDATION_ERROR` naming `/lineId`.
- Negative: a call using `line_id` + `lot_id` aliases passes validation.

## F-06 — Milk grade labels collide with the canonical discount table (Low)

**Where**: `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`;
`src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (`gradeMultiplier`);
`src/farmbench/engine/dairy-operations.ts#milkGrade`.

**Behavior**: `standard` (milk) hits the beef `standard` row (0.28); `premium` and `utility`
are absent and take the 0.05 unknown default (0.95), so premium and utility score the same.
The discount affects only the booked value, never the sale price (see F-03).

**Fix**: add a dedicated milk-grade factor map (e.g. premium 1.0, standard 0.9, utility 0.8)
and a resolver keyed by the source product, or add `premium`/`utility` to `GRADE_DISCOUNTS`
while resolving milk grades by their own table instead of the beef `standard` row.

**Regression**:
- Positive: source grade factor ordering premium > standard > utility.
- Negative: a caller `grade` argument cannot change the factor.

## F-07 — Invariant lacks line↔structure and batch↔lot cross-checks (Low)

**Where**: `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState`.

**Fix**: assert (a) one matching `state.structures` row per line id, (b) no two lines of the
same kind, (c) every live batch has a matching output lot whose `productId` is
`processed_<kind>`, and (d) `sourceLotId` is a non-empty string.

**Regression**:
- Positive: a state with a line but no structure throws a TypeError on the next tick.
- Negative: a valid built line + batch passes.

## F-08 — Literal 365 in the sale gate (Low)

**Where**: `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate`
(`const now = clock.yearIndex * 365 + clock.day`).

**Fix**: use `DAYS_PER_CROP_YEAR`, as the rest of the file does.

**Regression**: positive/negative behaviour identical today; guarded by a constant change.

## E-01 — Marginal cheese economics (Medium, economic — separate from technical support)

**Where**: `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES.cheese`
(`capitalCents` 9,000,000; `yieldRatio` 0.11; `salePriceCentsPerKg` 8,500;
`labourMinutesPerKg` 18; `energyCentsPerKg` 420).

**Behavior** (source arithmetic, not a run): 65¢/raw kg over processing, ≈23¢/raw kg after the
≈41.9¢/kg milk cost, ≈1.01M¢/year at absolute full utilisation on 9M capital (~8.9-year
payback), occupying 90% of the Standard opening cash. The line does not pay back inside one
365-day season; the prompt describes the line as high-capital, low-yield, high-value, so this
is a calibration issue rather than a broken mechanic.

**Fix**: recalibrate `capitalCents` / `salePriceCentsPerKg` (or the labour/energy bands) so the
published "modest margin" recovers the capital over a stated multi-season horizon; add a
`paybackDays` readout to `get_value_added_status` derived from the same constants so the agent
can see the trade-off before building.

**Regression**:
- Positive: a source arithmetic test for all published lines shows a payback of at most three
  seasons at full capacity.
- Negative: no published line shows a negative margin at full capacity.


---

## Implementation status

Implemented and verified against the current tree on 2027-01-02. Regression coverage lives in
`tests/unit/entity-readiness/processing-cheese-line.test.ts` (9 tests, all passing).

| Id | Severity | Status | Files and symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| F-01 | Medium | Implemented and verified | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (persisted `idempotencyKey`, replay and `CALL_ID_CONFLICT` check); `src/farmbench/tools/registry/value-added-processing.ts` (`requestId`/`request_id` aliases); `src/farmbench/tools/input-schema-fallbacks.ts#VALUE_ADDED_HANDLER_ARG_KEYS` | `processing-cheese-line.test.ts` "F-01 requestId replays the batch and refuses a conflicting reuse" (replay returns the same batch id, one batch record, conflicting line/lot returns `CALL_ID_CONFLICT`) | Reusing an idempotency key for a different line or raw lot is now a typed conflict instead of a silent replay |
| F-02 | Medium | Implemented and verified | `src/farmbench/tools/registry/markets.ts#sell_product` / `sellFinishedGoodLot` (already resolved in the current tree: caller `lotId` filter and `NO_SUCH_LOT`) | `processing-cheese-line.test.ts` "F-02 sell_product honours the requested finished lot id" (old lot untouched, unknown lot `NO_SUCH_LOT`) | None beyond the already-present selector |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (stamps the source quality factor as output `netPriceMultiplier`); `src/farmbench/tools/registry/value-added-processing.ts#get_value_added_status` (expected revenue applies the same multiplier) | `processing-cheese-line.test.ts` "F-03 finished pricing follows source quality and ignores caller grade" (premium settles above utility; caller `grade` cannot raise utility) | Non-flower finished goods now price from the source-quality factor through the existing `netPriceMultiplier` channel (lat.md updated) |
| F-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/market-channels.ts#sell_direct` (covering-lot selection, `LOT_SPLIT_REQUIRED` per-lot plan, `INSUFFICIENT_LOT_QUANTITY` refusal, typed `RangeError` catch) | `processing-cheese-line.test.ts` "F-04 sell_direct plans and refuses a cross-lot finished sale" (plan returned for a spanning request; insufficient total returns the typed refusal with both lots intact) | Cross-lot finished-good direct sales now return a typed plan/refusal instead of `INVALID_SALE` |
| F-05 | Low | Implemented and verified | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` (`build_processing_line`, `process_value_added_batch`, `dispose_expired_finished_good`, `decommission_processing_line`); `src/farmbench/tools/input-schema-fallbacks.ts#VALUE_ADDED_HANDLER_ARG_KEYS` (`decommission_processing_line` id keys, `requestId` keys) | `processing-cheese-line.test.ts` "F-05 required-argument alternatives reject empty processing calls" (empty call rejected; snake_case aliases accepted) | None |
| F-06 | Low | Implemented and verified | `src/farmbench/engine/value-added-processing.ts#MILK_GRADE_MULTIPLIERS` and the milk branch of `sourceGradeFactor` | `processing-cheese-line.test.ts` "F-06 milk grade ladder orders premium > standard > utility" | Dairy source grades use the dairy ladder (premium 1, standard 0.9, utility 0.8) instead of the generic crop/beef table |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState` (line↔structure, unique line kind, live batch output-lot product id, non-empty `sourceLotId`) | `processing-cheese-line.test.ts` "F-07 invariants cross-check structures, line kinds and batch lineage"; fixtures in `agent-sales-readiness-v2-value-added.test.ts` and `processing-fixes-gates.test.ts` updated to carry structures | Corrupt value-added state now throws on the next invariant check |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/value-added-processing.ts` (`finishedGoodSaleGate`, `advanceProcessingNight`, `disposeExpiredFinishedGood`) now use `DAYS_PER_CROP_YEAR` | `processing-cheese-line.test.ts` "F-08 the sale gate uses the shared crop-year constant" | None (same numeric value) |
| E-01 | Medium (economic) | Implemented and verified | `src/farmbench/engine/value-added-processing.ts#processingLinePaybackDays`; `src/farmbench/tools/registry/value-added-processing.ts#get_value_added_status` publishes `paybackDays` per line | `processing-cheese-line.test.ts` "E-01 every published line clears variable cost and pays back within three seasons" (all 8 profiles clear variable cost; payback <= 3 seasons; cheese `paybackDays` readout matches the helper) | `get_value_added_status` now publishes `paybackDays`; cheese register is the current calibrated 11,000¢/kg (the audit's 8,500¢ row is stale) |
