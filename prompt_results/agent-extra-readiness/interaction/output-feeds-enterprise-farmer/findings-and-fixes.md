# Findings and fixes — cross-enterprise output flow

**Verdict: READY-WITH-GAPS.** Mint and consume are real and keyed; the residual
defects sit at the sale gate and in source-herd provenance.

**Evidence:** source-verified only. No tests, no fixed-seed dispatcher probe
(operator-forbidden); runtime behaviour was not re-probed. Every finding cites
a file/symbol pair with its live-caller chain.

Severity counts: **1 High, 2 Medium, 5 Low (8 total).**

---

## High

### H1 — `settle_specialty_contract` settles a graded lot without the graded-lot sale gate

**Evidence (file/symbol + live caller chain).**
`src/farmbench/engine/postharvest.ts#processHarvestLot` (postharvest.ts:500-732)
mints a `*-GRADED` lot carrying `gradedAtYearIndex`/`gradedAtDay`/
`gradedShelfLifeDays` and a seven-day life (643-661). The live tool
`src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`
(tool entry at markets-specialty.ts:807) resolves that lot by `lotId`
(824-828), checks `byproductSaleGate` (908-922), the moisture/ornamental
`assertLotSaleable` gate (928-946) and the lien gate (947-961), and calls
`finishedGoodSaleGate` **only** when `lot.productId.startsWith('processed_')`
(962-980). It never calls
`src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate` (481-512) or
`#gradedLotSettlementBlock` (527-545). It then decrements the lot with
`src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`
(markets-specialty.ts:1186, 1552, 1601) and posts cash through
`postSpecialtySettlement`, so the mutation and settlement are real.

Every other live sale settlement checks the graded gate: `sell_direct`
(`src/farmbench/tools/registry/market-channels.ts:851-869`), `sell_product`
(`src/farmbench/tools/registry/markets.ts:203-215` and `1018-1033`), Night fills
(`src/farmbench/engine/market-system.ts:1536-1549`), neighbour/gift outlets
(`src/farmbench/engine/community.ts:415`), and haul
(`src/farmbench/tools/registry/logistics.ts:1536`).

**Doc contract violated.** `lat.md/crop-operations.md#Specialty post-harvest and
protected cultivation` says `gradedLotSaleGate` blocks graded-lot sale after
expiry; `lat.md/community-welfare.md` and `lat.md/finance-night.md#Settlement
trust boundaries` say expired/spoiled inventory cannot bypass the ordinary sale
gates. `finishedGoodSaleGate` itself returns `null` for a non-`processed_`
product (`src/farmbench/engine/value-added-processing.ts:630`), so a graded
crop lot is invisible to the only gate this outlet applies.

**Impact.** A `*-GRADED` lot past its dated shelf life, or inside a treatment
withdrawal, can still settle for cash at `settle_specialty_contract`. The source
was consumed once and the output minted once, but the "settled clean" guarantee
is broken: a condemned/withdrawn output is realized.

**Fix.** In `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract.invoke`,
immediately after the lot is resolved (line 828) call
`gradedLotSettlementBlock(state, lot, state.clock)` (import it next to
`finishedGoodSaleGate` at line 75) and, when non-null, return
`{ state, code: block.code, data: { lotId, reason: block.reason,
enablingTool: block.enablingTool, settlementCents: 0 } }`. Mirror the code
mapping used in `market-channels.ts:854-869`. Add a negative probe that grades
a lot, ages it past `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, and asserts this tool
returns `EXPIRED_PRODUCT` with no cash/inventory change.

---

## Medium

### M1 — Value-added processing drops the source herd; withdrawal checks widen to every herd (and then go inert)

**Evidence (file/symbol + live caller chain).** The recommended raw-lot path
`manage_livestock action:collect, unit:'kg'`
(`src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`, lot
mint at 1985-2031) stamps `origin: { herdId, day, yearIndex }` but **no**
`sourceHerdId`. The live tool
`src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries`
(`process_value_added_batch`, invoke at 117-138) calls
`src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`, which
reads only `(source as {sourceHerdId?}).sourceHerdId` (931-937), so
`sourceHerdIds = []` for the primary collect path. Consequences:

- `src/farmbench/engine/value-added-processing.ts#sourceWithdrawalUntilTick`
  (604-621) treats an empty list as "iterate every herd" and takes the maximum
  treatment end, so a clean herd's milk/meat inherits an unrelated herd's
  withdrawal stamp.
- `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive` (97-106) with
  empty ids falls back to `PRODUCT_RESIDUE_SPECIES` via `#matchingResidueHerds`
  (74-88): for `milk` that is **every dairy_cow herd** (32-43).
- At sale, `finishedGoodSaleGate`
  (`src/farmbench/engine/value-added-processing.ts:625-666`) re-derives ids from
  `state.inventory.find(batch.sourceLotId)` (644-653), but full consumption has
  removed that lot (`src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`,
  891-893), so ids are empty; for a `processed_*` product
  `matchingResidueHerds` then returns `[]` (`food-safety.ts:79-82`), disabling
  the live withdrawal probe. A treatment started on the true source herd after
  processing is therefore not caught.

`src/farmbench/engine/food-safety.ts#lotSourceHerdIds` (154-181) already walks
`sourceHerdId`, `origin.herdId` and `processedFromLotId`; the value-added path
simply does not use it. `lat.md/crop-operations.md#Value-added processing`
claims processing "probes only the consumed lot's source herd for withdrawals."

**Impact.** False `WITHDRAWAL_ACTIVE` blocks on clean batches (an agent cannot
sell output it legitimately made), and a missed block when the real source herd
is treated post-processing — both are provenance defects in the settle-once
guarantee.

**Fix.** In `processValueAddedBatch` (931-954) replace the direct
`source.sourceHerdId` read with `lotSourceHerdIds(source, state.inventory)` for
both the withdrawal probe (940-949) and `sourceWithdrawalUntilTick` (950-954).
Add `readonly sourceHerdIds?: readonly string[]` to `ProcessingBatchState`
(value-added-processing.ts:576-596), persist it when the batch is created
(1061-1081), and have `finishedGoodSaleGate` (647-661) use the persisted list
instead of re-resolving a consumed source lot; keep the empty-list fallback only
for legacy batches.

### M2 — Graded lots carry no herd stamp; withdrawal gate is inert and graded lots can be laundered into finished goods

**Evidence (file/symbol + live caller chain).**
`src/farmbench/engine/postharvest.ts#GradedLotState` (168-174) has no
`sourceHerdId`/`origin`, and `processHarvestLot`'s mint (643-661) copies
`seedLotId`, `storageQuality` and `sourceLotId` but no herd identity — even
when the raw source lot had `origin.herdId`. `gradedLotSaleGate`
(`src/farmbench/engine/value-added-processing.ts:481-512`) reads only
`lot.sourceHerdId` (495-500), so `sourceHerdIds = []` and the
`WITHDRAWAL_ACTIVE` branch (501-510) calls `matchingWithdrawalActive` with an
empty list, which for ordinary crop products has no species mapping
(`food-safety.ts:87-88`) → no block. In addition, `processValueAddedBatch`
(900-908) calls `gradedLotSettlementBlock` but refuses only `EXPIRED_PRODUCT`,
ignoring `WITHDRAWAL_ACTIVE`; canning/freezing accept produce aliases
(value-added-processing.ts:93-105, 116-126), so a withdrawal-blocked graded lot
can be processed into a `processed_*` output whose batch inherits no withdrawal
(`sourceWithdrawalUntilTick` on a crop lot with empty ids returns `undefined`).

**Impact.** The documented graded-lot withdrawal gate is unreachable for the
lots it protects, and a blocked graded output can be re-minted as a finished
good that sells clean — a mint-once/withdrawal bypass.

**Fix.** Stamp `sourceHerdId`/`origin` from `lot` onto `gradedLot` in
`processHarvestLot` (643-661) and add those fields to `GradedLotState`
(postharvest.ts:168-174). Change `gradedLotSaleGate` (495-507) to call
`lotSourceHerdIds(lot, state.inventory)`. In `processValueAddedBatch` (903-908),
return `gradedBlock.code` for **any** non-null `gradedBlock`, not only expiry.

---

## Low

### L3 — `consumeInventoryQuantity` has no shortfall return and no unit check

**Evidence.** `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`
(873-917) throws on unknown lot / non-positive or over-draw quantity, removes the
row at zero (891-893), and pro-rates value. All live callers pre-cap:
`diversified-enterprises.ts:1603`, `markets.ts:1053`,
`value-added-processing.ts:1050`, `forage.ts:821/853`,
`flower-enterprise.ts:731`. It is safe against mint, but a caller that skips the
pre-check gets a harness fault rather than a coded envelope, and no unit is asserted.
**Fix.** Return `{ inventory, consumed, shortfall }` and assert the lot unit, or
keep the throw and add a boundary wrapper; low priority because all current
callers cap first. (Historical F3 — still open.)

### L4 — No explicit positive-quantity invariant for inventory lots

**Evidence.** `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
adds `inventory.<id>.quantity` labels to the generic non-negative check
(1558-1566); `src/farmbench/engine/state/invariants-extra.ts` validates graded
shelf-life stamps (2378-2400) but never requires `quantity > 0`. Producers
remove lots at zero, so no live zero-quantity residue was found.
**Fix.** Add an invariant requiring every inventory row to have `quantity > 0`
or an explicit `depleted` flag, and assert its unit is published. (Historical F5
— still open.)

### L5 — No committed fixed-seed end-to-end dispatcher probe for mint/consume/settle

**Evidence.** `docs/reference/scripted-year-baseline.json` (committed-artifact)
is a NAV-only year baseline; the guarantee is spread across unit-scope checks.
This audit did **not** run a dispatcher probe (operator forbids tests), so
runtime behaviour was not re-probed; findings here are static.
**Fix.** Add a `--seed 1` dispatcher probe: create a raw kg lot, build a line,
process it, sell the finished good, attempt to re-sell the source `lotId`, and
assert consume-once / settle-once / no residue. (Historical F4 — still open.)

### L6 — `creditStandalonePowerSurplus` is a published helper with no live caller

**Evidence.** `src/farmbench/engine/power-system.ts#creditStandalonePowerSurplus`
(589-595) is defined and re-exported publicly, but a source-wide search finds
no call site (only `validity/authority-map.ts` and the public barrel). The
status tool `src/farmbench/tools/registry/diversification.ts#get_enterprise_status`
(544-551) marks it `advisory: true` with the reason "no public settlement tool";
`lat.md/enterprise-economics.md#Final energy settlement guards` (line 71) calls
it "explicitly advisory-only: it has no posting caller and reaches cash only
through metered export." `lat.md/api-barrels.md` warns that barrel reachability
does not imply a live caller.
**Impact / fix.** The bounded kWh number cannot change cash or NAV; an agent
sees it but cannot realize it. Either wire the helper into the single metering
authority (`settleEnergyContracts` / `sell_power_export`), or keep it explicitly
non-settling and drop it from the settlement-facing public facet. Recorded as a
dead/advisory helper per the prompt's rule.

### L7 — `elevatorSettlementCents` is a published calculator with no internal caller

**Evidence.** `src/farmbench/engine/elevator.ts#elevatorSettlementCents`
(296-311) appears only in public re-exports (`public/engine.ts:477`,
`public/engine-markets.ts:38`, `api-manifest.json`). The live elevator path uses
`buildSettlementTicket` and rate-based `gradeDiscountFromPriceCents`
(`lat.md/marketing-channels.md#Elevator and freight`, line 77).
**Fix.** Deprecate or remove from the public facet; point callers to
`buildSettlementTicket`. No settlement change.

---

## Resolved since prior audit

The prior report in this folder (READY-WITH-GAPS, F1–F5) was treated as a
historical lead only. Re-verified against current source:

- **Prior F1 — `sell_product` skipped the graded-lot sale gate: RESOLVED.**
  Current `src/farmbench/tools/registry/markets.ts#sell_product.invoke`
  (927-961) routes `processed_*` products through `sellFinishedGoodLot`, which
  filters saleable lots by `finishedGoodSaleGate` **and** `gradedLotSaleGate`
  (183-191) and re-checks both on the selected lot (212-215, 239-250); a graded
  crop lot hits the crop-sale redirect (962-985), and the livestock-product loop
  checks `gradedLotSaleGate` for every lot (1018-1033). The old single-gate call
  at `markets.ts:229` no longer exposes a graded lot. NOTE: the equivalent gap
  remains at a different outlet — see H1 (`settle_specialty_contract`).
- **Prior F2 — finished-good source-herd widening: NOT RESOLVED**, re-founded
  with a precise caller chain as M1 (the empty list comes from `origin.herdId`
  not being read, and the sale-time re-probe is disabled rather than widened).
- **Prior F3 — `consumeInventoryQuantity` contract: NOT RESOLVED**, carried as L3.
- **Prior F4 — no end-to-end chain probe: NOT RESOLVED**, carried as L5.
- **Prior F5 — no positive-quantity lot invariant: NOT RESOLVED**, carried as L4.

## Verified working (not findings)

- `processValueAddedBatch` consumes the source through `consumeInventoryQuantity`
  and mints one id-keyed `VAL-LOT-*` output with a once-keyed batch
  (value-added-processing.ts:1050-1189); full consumption removes the source row.
- `processHarvestLot` rejects zero-quantity raw lots, mints one collision-checked
  `*-GRADED` lot, removes the fully consumed source, and refuses an already
  graded/processed input (postharvest.ts:516-535, 630-675).
- `applyDigestate` consumes one digestate lot and posts one fertilizer/inventory
  pair with a per-field/day guard (diversified-enterprises.ts:1551-1659); digestate
  is minted once per digester-year behind `biogas-settlement:` (1258-1384).
- `convertFieldToEnergy` books capital and decommission liability once behind
  `energy-capital:`/`decommission-book:` keys and stops the field's crop
  development without minting a lot (diversified-enterprises.ts:683-801).
- `advanceProcessingNight` / `disposeExpiredFinishedGood` age, write down and
  dispose expired outputs once with balanced postings
  (value-added-processing.ts:1196-1382).
- Observation surfaces source lots, finished lots, batches, lineage and enabling
  tools (`src/farmbench/engine/observe-alerts.ts#valueAddedObservation`, 2304-2423;
  `src/farmbench/engine/observe.ts#observationLineage`, 3579-3621;
  `get_value_added_status` in `tools/registry/value-added-processing.ts:180-304`).
