# Findings and fixes — freezing line

Re-derived from current source on 2026-12-29. All claims `source-verified` unless marked
`source-derived arithmetic`. No runtime probe was executed.

Severity: **Critical** (core-loop blocker / state corruption / harness crash / money mint),
**High**, **Medium**, **Low**.

Resolved items from prior audits (CF1-CF5, PH-02/PH-04, CL-01/CL-02, expiry-alert wiring) are
not re-reported as open.

---

## FRZ-01 — High — `processValueAddedBatch` drops the persisted `lineHighWater`

**Evidence (source-verified).**
`buildProcessingLine` persists `lineHighWater: nextLineSequence`
(`src/farmbench/engine/value-added-processing.ts:864`) so a decommissioned line can be rebuilt
without reusing a retained structure id. `processValueAddedBatch`
(`value-added-processing.ts:945`) rebuilds the `valueAdded` object as
`{ lines, batches, batchSequence, processedDayKey, processedTodayKgByLine }` and never spreads
`...valueAdded`, so `lineHighWater` is lost after the first batch.

`decommissionProcessingLine` (`value-added-processing.ts:893`) keeps the structure row.
Sequence: build `freezing` (`VAL-freezing-0-5-1`, `lineHighWater=1`) → process a batch (mark
lost) → decommission → rebuild `freezing` the same day. `nextLineSequence` is
`Math.max(0, 0) + 1 = 1`, so the new line id equals the retained structure id; the next
`runTick` reaches `assertStructures` (`src/farmbench/engine/state/invariants.ts`) and throws
on the duplicate structure id.

**Fix.**
Carry the high-water mark through `processValueAddedBatch`:
`valueAdded: { ...valueAdded, lines: ..., batches: ..., batchSequence: sequence, processedDayKey: dayKey, processedTodayKgByLine: ... }`.
Also add an assertion in `assertValueAddedState` that `lineHighWater` is at least the highest
numeric suffix among live line ids.

**Regression scenarios.**
- Positive: build line on day 5 → process one batch → decommission → rebuild same day; new
  id is `...-2`, `assertStateInvariants` passes, both structure rows exist.
- Negative: a hand-built `valueAdded` object with `lineHighWater` below a live line suffix is
  rejected by `assertValueAddedState`; a decommission-to-sell path still passes.

---

## FRZ-02 — Medium — finished-good grade haircut applies at `sell_direct` but not at `sell_product`

**Evidence (source-verified).**
`processValueAddedBatch` downgrades `finishedGrade` from the raw grade when
`sourceGradeFactor < 1` (`value-added-processing.ts:1138-1145`). At `sell_direct`,
`directSaleEffectiveGrade` → `finishedGoodSaleGrade` returns that grade and
`qualityAdjustedPriceCents(channelPrice, grade)` applies the `GRADE_DISCOUNTS` haircut. At
`sell_product`, `sellFinishedGoodLot` (`src/farmbench/tools/registry/markets.ts:170`) computes
`const grade = flowerGood ? persistedFlowerSaleGrade(lot) : undefined;` and pays the flat
register price for a non-flower finished good. The same frozen lot therefore pays 1,500¢/kg
at `sell_product` and 1,125¢/kg (for grade `chilled`) at `sell_direct`.

**Fix.**
In `sellFinishedGoodLot` apply `qualityAdjustedPriceCents(registerPriceCentsPerKg, finishedGoodSaleGrade(lot))`
for all finished goods (the `frozen: 0` register row leaves conforming lots at 1,500¢/kg and
only haircuts downgraded lots), with one shared helper so both outlets use the same grade
authority.

**Regression scenarios.**
- Positive: a conforming `frozen` lot sells at 1,500¢/kg through both outlets; a
  `chilled` finished lot is haircut identically at both outlets.
- Negative: a caller `grade` label still cannot upgrade the persisted lot grade.

---

## FRZ-03 — Medium — `process_value_added_batch` has no idempotency key

**Evidence (source-verified).**
The handler reads no `callId`/`batchKey`. The dispatcher builds its cache key as
`native:<roundsUsed>:<contentHash>` when `callId` is absent
(`src/farmbench/runner/dispatcher.ts:939-957`), so only an identical call in the same round is
deduplicated. A retry in the next round on a partly consumed lot (e.g. 300 kg of a 400 kg
lot) consumes the remaining 100 kg and mints a second `VAL-BATCH`/`VAL-LOT` pair with a second
labour/energy ledger entry. (Matches the remaining caveat CL-05.)

**Fix.**
Add an optional idempotency argument (`batchId`/`callId`) to the tool and persist the used key
on the batch or in a bounded applied-keys map in `ValueAddedState`; refuse or return the
existing batch when the key repeats. Alternatively accept `lotId` + `packaged` + day as an
implicit one-batch key for the line and return the existing batch on a repeat.

**Regression scenarios.**
- Positive: two identical calls with the same `callId` produce one batch and one ledger entry.
- Negative: a new `callId` on the same partly consumed lot processes the remainder normally.

---

## FRZ-04 — Medium — `sell_product` cannot select or split a finished lot

**Evidence (source-verified).**
`sellFinishedGoodLot` (`markets.ts:170-210`) takes only `product` and `quantity`, and resolves
`const lot = saleableLots.find(qty >= requested) ?? saleableLots[0] ?? lots[0]`. There is no
lot selector; if no single lot covers the quantity it returns `INSUFFICIENT_INVENTORY` even
when the total across lots is sufficient. An agent cannot target the oldest frozen lot, sell
across lots, or avoid a lot that will spoil (CL-06).

**Fix.**
Add an optional `lotId` argument to `sell_product`, honouring it when supplied (exact-lot
resolution with `NO_SUCH_LOT` on a miss), and fall back to deterministic oldest-first
selection for unnamed calls. Reuse the same resolution in both outlets.

**Regression scenarios.**
- Positive: name the oldest of two `processed_freezing` lots and only that lot is consumed;
  an unnamed call consumes the oldest saleable lot.
- Negative: a named lot that is expired returns `EXPIRED_PRODUCT` while the other lot stays
  sellable.

---

## FRZ-05 — Medium — a failed processing structure still processes at full capacity

**Evidence (source-verified).**
`processValueAddedBatch` resolves the line from `valueAdded.lines` and never reads
`state.structures[].condition`; `struct-wear-night` lowers structure condition every 30 days
and `STRUCTURE_FAILED_CONDITION_PCT` is imported but used only inside
`finishedShelfLifeMultiplier`. By contrast `processHarvestLot` refuses `STRUCTURE_FAILED` when
`lineStructure.condition <= 0`. A worn or event-damaged freezing structure keeps producing at
the full 300 kg/day.

**Fix.**
Check the shared structure row in `processValueAddedBatch` (condition ≤ 0 →
`STRUCTURE_FAILED` with `enablingTool: 'repair_structure'`), and optionally scale capacity by
condition as the post-harvest path does.

**Regression scenarios.**
- Positive: a line whose structure condition is 0 returns `STRUCTURE_FAILED` with no batch
  minted; repairing the structure restores production.
- Negative: a healthy structure at condition 100 processes the full 300 kg/day.

---

## FRZ-06 — Medium — value-added deadline mirrors stay on the wall after a sale

**Evidence (source-verified).**
`recordNightNotice` (`value-added-processing.ts:353-393`) adds a `state.scheduled` row for
`VALUE_ADDED_EXPIRY_DEADLINE` / `VALUE_ADDED_CURE_DEADLINE` / `VALUE_ADDED_BATCH_EXPIRED`.
No sale or disposal path, and not `advanceProcessingNight`, removes that row, and
`scheduledDeadline` (`observe-alerts.ts:736`) projects every scheduled row without checking
whether the batch still exists. The wall shows an overdue deadline for a lot the agent has
already sold (VA-05).

**Fix.**
Prune the mirror keyed by `NOTICE-VALUE-ADDED-` when the batch leaves `valueAdded.batches` (in
the sale outlets, `disposeExpiredFinishedGood`, and `advanceProcessingNight`), or filter
`state.scheduled` rows whose batch id no longer resolves inside `buildObservation`.

**Regression scenarios.**
- Positive: after a batch is sold, the next observation drops its deadline row.
- Negative: a live batch inside the seven-day warning window still shows its deadline.

---

## FRZ-07 — Low — expiry-day disposal precondition and status flag disagree

**Evidence (source-verified).**
`finishedGoodSaleGate` returns `EXPIRED_PRODUCT` when `now >= expires`, and
`get_value_added_status` computes `expired = ageDays >= effectiveDays` and reports
`expectedRevenueCents: 0` / `spoilageSharePct: 60` on that day, but only sets
`spoiled: true` / `enablingTool: dispose_expired_finished_good` when `batch.spoiled === true`.
`disposeExpiredFinishedGood` (`value-added-processing.ts:1413`) returns `PRECONDITION_FAILED`
until `batch.spoiled === true`, which is only written by the following Night.
Separately, `valueAddedAlerts` reports `daysToExpiry === 0` with `enablingTool: sell_direct`,
though the sale is already blocked.

**Fix.**
In `disposeExpiredFinishedGood` accept `now >= produced + effectiveShelfLifeDays` as the
precondition (and still stamp `spoiled`), and in `valueAddedAlerts` / `get_value_added_status`
select `dispose_expired_finished_good` when `daysToExpiry <= 0`.

**Regression scenarios.**
- Positive: on the expiry day, `get_value_added_status` reports `spoiled` and disposal
  succeeds.
- Negative: a batch one day inside its shelf life still returns `PRECONDITION_FAILED` on
  disposal and remains sellable.

---

## FRZ-08 — Low — blocked finished-good sale points at the wrong recovery tool

**Evidence (source-verified).**
In `sell_direct` (`market-channels.ts:916-931`) an `EXPIRED_PRODUCT` block sets
`enablingTool: 'get_food_safety_status'`; for other blocks it sets
`process_value_added_batch`. In `settle_specialty_contract` it always sets
`process_value_added_batch`. The recovery for an expired finished good is
`dispose_expired_finished_good`.

**Fix.**
Map `EXPIRED_PRODUCT` → `dispose_expired_finished_good` in both outlets;
`TRACEABILITY_INCOMPLETE` → `record_chain_audit`; `WITHDRAWAL_ACTIVE` → the existing
withdrawal path.

**Regression scenarios.**
- Positive: selling an expired frozen lot returns `EXPIRED_PRODUCT` with
  `enablingTool: dispose_expired_finished_good` at every outlet.
- Negative: the returned tool is resolvable through the registry (`validateRegisteredToolReference`).

---

## FRZ-09 — Low — `quantity` is admitted but silently ignored by `process_value_added_batch`

**Evidence (source-verified).**
`COMMON_TOOL_ARG_KEYS` includes `quantity`/`quantityKg` (`input-schema-fallbacks.ts:1470`), so
the generated provider schema for `process_value_added_batch` accepts them, while the handler
reads only `lineId`/`lotId`/`packaged` and echoes only `grade`/price keys in `ignoredArgs`. The
agent gets no indication that its quantity was discarded (the batch is capacity-clipped).

**Fix.**
Add `quantity`/`quantityKg` to the handler's `ignoredArgs` when supplied, or remove them from
this tool's schema so the dispatcher rejects them with `unsupportedArgs`.

**Regression scenarios.**
- Positive: a call with `quantity: 10` returns `ignoredArgs: ['quantity']` and processes up to
  the capacity cap.
- Negative: a `quantity` key declared `honoured` in a registry test actually changes the
  consumed kg.

---

## FRZ-10 — Low — `settle_specialty_contract` gates processed lots, then can never price them

**Evidence (source-verified).**
`markets-specialty.ts:1007` calls `finishedGoodSaleGate` for a `processed_*` lot, then
`markets-specialty.ts:1346` computes `marketPrice(market, marketCrop(lot.productId)) ?? 0`
which is 0 (there is no market price for `processed_*`), returning `INVALID_SALE`
"no market price available". This path is effectively unreachable for a healthy processed lot
and silently does nothing useful.

**Fix.**
Reject `processed_*` at the top of the specialty settlement with a specific
`UNSUPPORTED_PRODUCT`/redirect to `sell_direct`/`sell_product`, or price it from
`finishedGoodPriceCentsPerKg` if a specialty programme actually covers processed goods.

**Regression scenarios.**
- Positive: a processed lot passed to `settle_specialty_contract` returns a redirect or a
  register-priced settlement.
- Negative: an expired processed lot still returns `EXPIRED_PRODUCT` before any price work.

---

## FRZ-11 — Low — finished-good cold-storage shelf-life multiplier is unreachable

**Evidence (source-verified).**
`finishedShelfLifeMultiplier` (`value-added-processing.ts:614`) scales shelf life 1.5/1.2/0.75
from a holding structure's `holdingTempC` when the lot has `storageStructureId`. No public tool
assigns `storageStructureId` to a `processed_*` kg lot (grain/root storage reject those units;
`hold_flowers` is ornamental-bunch only), so the multiplier is always 1 and only `packaged`
(+7 days for 3¢/kg) changes effective life.

**Fix.**
Add a finished-good cold-storage placement route (e.g. `manage_storage action=hold_finished_good`) that
writes `storageStructureId` within a cooler's capacity, and expose the enabling tool from
`get_value_added_status`.

**Regression scenarios.**
- Positive: a frozen lot placed in a working cooler reports 1.5× `effectiveShelfLifeDays`.
- Negative: with no cooler, the multiplier stays 1.0.

---

## FRZ-12 — Low (adjacent) — post-harvest line id reuse on decommission/rebuild

**Evidence (source-verified).**
`buildPostharvestLine` (`postharvest.ts:368`) derives `POST-<yearIndex>-<n>` from live lines
only (no persisted high-water mark), while `decommissionPostharvestLine` retains the shared
structure row. Decommission then rebuild the same kind in the same year reuses the id
(`POST-0-1`) → duplicate structure id → `assertStructures` throws on the next tick. Because the
post-harvest line is the feeder surface for the freezing batch (stage 6), this can strand the
quality-upgrade step.

**Fix.**
Mirror `ValueAddedState.lineHighWater` in `PostharvestState`, write it in
`buildPostharvestLine`, use it as the allocator floor, and validate it in
`assertPostharvestState`.

**Regression scenarios.**
- Positive: decommission `wash_pack` then rebuild it the same year yields a new id and two
  distinct structure rows; the next tick passes.
- Negative: a duplicate post-harvest line kind still returns `ALREADY_INSTALLED`.

---

## FRZ-13 — Low — freezing-line register margin is very large relative to other lines

**Evidence (source-derived arithmetic).**
At `salePriceCentsPerKg = 1,500`, yield 0.97, labour 150¢/kg and energy 480¢/kg, contribution
is ≈ 798.5¢ per kg raw input (≈ 56.7 % of revenue) and payback is ≈ 23 days at the 300 kg/day
cap (see [stage-09-profit.md](stage-09-profit.md)). By contrast canning contributes ≈ 420¢/kg
raw. This is a calibration question rather than a correctness bug; it is reported because it
may economically dominate other enterprises.

**Fix.**
Recalibrate `PROCESSING_LINES.freezing.salePriceCentsPerKg` (or energy/labour) so the
per-unit contribution is comparable with sibling lines, and add a calibration test that
asserts a bounded contribution margin per line.

**Regression scenarios.**
- Positive: a unit test walks every `PROCESSING_LINES` entry against its raw input and
  asserts the contribution ratio stays within a published band.
- Negative: a price change that pushes the margin outside the band fails the test.
