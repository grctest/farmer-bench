# Findings and fixes

Severity-ranked, all **source-verified** in this checkout. No probe was executed (runner brief: no tests, benchmarks or long simulations).

Summary: **Critical 0 · High 3 · Medium 4 · Low 3**.

## What works (positive evidence)

- One fail-fast hub: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` is called after every state-changing tool (`runner/dispatcher.ts` lines 1618–1639), on every Night tick (`engine/tick.ts` lines 116–118 via `engine/facade.ts#endPhase` lines 329–335) and on every persisted read (`persistence/snapshot-storage.ts` line 354, `run-store.ts` line 1054, `run-manifest.ts` line 114).
- Work-order ids are monotonic and enforced: `scheduler/work-orders.ts#allocateWorkOrderId` (46–67) with `workOrderIdSequence` checked at `invariants.ts` 1406–1412.
- Credit-disbursement ids are monotonic: `tools/registry/finance-credit.ts` 435–448 uses the persisted `credit_request_seq` explicitly because "array length would reuse ids after a disbursement is removed".
- Apiary colony ids use a persisted high-water written by both establish and split (`engine/apiary-gates.ts` 55–80; `tools/livestock/registry-livestock-bees-actions.ts` 303/348, 1105/1210) and checked by `invariants-livestock.ts` 626–637.
- Mixing-pad spill ids use a persisted high-water with the exact `length + 1` rationale documented in `engine/nutrient-timing.ts` 599–601 and validated in `invariants-extra.ts` 3053–3122.
- Fired workers are retained (`employed: false`, `tools/registry/labor.ts` 1075–1090) so worker ids never recycle.
- Same-state duplicates are surfaced, not swallowed: dispatcher rejects with `VALIDATION_ERROR` / `INVARIANT_VIOLATION`.

---

## F1 · HIGH · Scheduled-item ids are minted from `state.scheduled.length + 1`

**Where**

- `src/farmbench/tools/registry/markets.ts#place_limit_order` line 410: ``id: `SCHED-${state.scheduled.length + 1}```
- `src/farmbench/tools/registry/markets.ts#send_to_processing` line 1892: ``id: `PROC-${state.clock.yearIndex}-${state.clock.day}-${state.scheduled.length + 1}```
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` line 2337: ``id: `PART-${state.clock.yearIndex}-${state.clock.day}-${herdId}-${state.scheduled.length + 1}```
- `src/farmbench/tools/livestock/registry-livestock-depth.ts` line 831 (`PROC-…`)
- `src/farmbench/tools/registry/programs.ts` lines 695 and 1052 (`GRANT-…`)
- `src/farmbench/tools/registry/logistics.ts` line 580 (`let sequence = state.scheduled.length + 1`)

**Live-caller chain**

1. The sell path removes scheduled rows: `market-system.ts#settleLimitOrdersNight` filters them at lines 1698, 1771, 1827; `engine/finance.ts#settleDueCreditDisbursements` filters at 1026–1028; `engine/livestock.ts` clears due parturition rows at 748–758; `engine/coop-system.ts` removes settled bookings at 218/275/602.
2. A later mint recomputes `length + 1`. With scheduled `[SCHED-3]` (length 1) the tool mints `SCHED-2`; with `[SCHED-3, SCHED-2]` (length 2) the next call mints `SCHED-3`, a duplicate of a live row.
3. `invariants.ts#assertUniqueIds` lines 1398–1401 reject the duplicate, and the dispatcher turns that into a rejected tool result (1618–1639). After the old row has settled, no duplicate exists and the reused id silently aliases the old notice (`NOTICE-LIMIT-FILLED-${item.id}`, `market-system.ts` line 1803) and ledger memo (`Limit order fill: ${item.id}`, line 1794).

**Why it matters**

This family is directly on the prompt's pivot: processor pickups and parturition forecasts shrink and grow `state.scheduled` many times per season. The failure is either a blocked legitimate order or an unverifiable history.

**Fix**

Replace every length-derived scheduled id with a persisted high-water allocation, following the existing pattern:

- add `extendedSystems.scheduledIdHighWater` (or one mark per family) to the state type;
- mint with `src/farmbench/core/ids.ts#nextSequenceAfter(prefix, state.scheduled, highWater)` and persist the returned slot;
- validate the mark in `assertScheduledItems` (`invariants-extra.ts` line 755) against every retained id, as `mixingPadSpillHighWater` is validated;
- alternatively mint from a stable once-key (kind + year + day + entity id) so replay and re-buy resolve the same id.

## F2 · HIGH · Field ids are re-minted after a land sale while field-keyed records survive

**Where**

- `src/farmbench/core/ids.ts#nextFieldId` lines 221–244 (scans fields, parcels, leases, work orders, scheduled only)
- `src/farmbench/tools/registry/leases.ts#sell_land` lines 1262–1267 removes the parcel and all its fields
- `src/farmbench/tools/registry/leases.ts` lines 480, 627, 920, 1480 and `land-auctions.ts` line 486 mint the replacement field

**Live-caller chain**

1. `sell_land` deletes `F-00N` from `state.fields`; apart from the parcel's CRP election it clears no field-keyed state.
2. Records still carrying that `fieldId` include `extendedSystems.harvestSummaries` (retained four crop years: `engine/harvest-summary.ts` line 12, shape at `state/types.ts` line 424), `water.irrigationEvents` (`state/water-state.ts` lines 52–61), field-scoped sensors (`state/sensing-state.ts` lines 30/48), ecosystem-market records (`state/advanced-systems-state.ts` line 386), manure application records (`state/manure-state.ts` lines 11/33/57) and NMP field plans (`invariants.ts` lines 557–570).
3. `nextFieldId` does not read any of those, so the next acquisition re-mints `F-00N`.
4. `upsertHarvestSummary` keys rows by `fieldId:cropId:yearIndex` (`harvest-summary.ts` lines 83–131), so the new field aggregates into the old field's recap and the old water/manure/NMP evidence now names a different physical field.

**Why it matters**

The prompt's "removed-then-re-added entity inherits an id still referenced by another record" is exactly this case, and the hub accepts it because it only sees the current state.

**Fix**

Persist `fieldIdHighWater` on extended state (or a retired-field set), have `nextFieldId` take every field-keyed seam as reference input, and add a hub check that a persisted field reference resolves to a field of the same generation. At minimum, extend `FieldIdReferenceState` with `harvestSummaries`, `water.irrigationEvents`, `sensing`, `advancedSystems` and `compliance` slices.

## F3 · HIGH · Machine id allocation misses persisted attachment and basis references

**Where**

- `src/farmbench/core/ids.ts#nextMachineId` lines 251–268 scans machines, term loans, work orders (`machineId`, `lastMachineId`, `powerUnitId`), scheduled (`id`, `productId`), program applications and auctions.
- `src/farmbench/tools/registry/machinery.ts` lines 244–247: "Distinct loan id: machine id alone is reused after a sale."
- `src/farmbench/tools/registry/machinery.ts#sell_machine` line 1504 refuses only machines in `boundMachineIds`.
- `src/farmbench/engine/scheduler/work-orders.ts#boundMachineIds` lines 1797–1802 filters on `order.machineId` only.

**Live-caller chain**

1. A work order stores an attachment reference: `tools/registry-work-orders.ts` lines 810–812 and 1289 write `configuredAttachmentId`; completion resolves it as an equipment **or machine** id (`engine/crop-operations.ts` lines 409–414; `engine/crop-completion.ts` lines 916–921).
2. `sell_machine` does not treat that reference as a binding, so the machine can be sold.
3. `nextMachineId` does not scan `configuredAttachmentId` (nor `effectData.requiredAttachmentId`), so a later `buy_machine`/`lease_machine` can mint the same `M-` id.
4. The hub does not check that reference for liveness either: `assertWorkOrders` checks only `machineId`/`operatorId` (`invariants.ts` lines 928–953), while `invariants-foundation.ts` line 800 only bounds the string.
5. The old order now resolves to the new machine.

The same scan gap exists for `programsState.funds` keys: `engine/tax.ts#recordPurchaseBasis` writes `tax_basis:<machineId>` (lines 44–71), which survives the sale and is never scanned by `nextMachineId`.

**Fix**

- Add `configuredAttachmentId`, every `effectData` machine/attachment id and `programsState.funds` keys to the `nextMachineId` reference inputs, or replace the scan with a persisted `machineIdHighWater`;
- validate all machine references in the hub (`powerUnitId`, `lastMachineId`, `configuredAttachmentId`, `requiredAttachmentId`);
- clear `tax_basis:<machineId>` on sale or scope it by purchase generation.

## F4 · MEDIUM · The opening herd is outside the herd high-water, and genetics pruning can erase its last reference

**Where**

- `src/farmbench/engine/scenario.ts` lines 223–237 (`H-001`) and 801–809 (no `herdIdHighWater`)
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#allocateHerdId` lines 126–139; high-water written only on a new-herd allocation (2151, 2198–2200, 2362–2369)
- `src/farmbench/engine/livestock-cohorts.ts#appendGeneticsRecord` lines 994–1013, cap 400 at line 73
- `src/farmbench/tools/registry/animal-care.ts#removeHead` lines 250–255 removes the herd

**Chain**

The opening herd has no high-water. Its only scanned references are live herds and genetics rows. Genetics rows are pruned first-in at 400, so a busy season can evict every `H-001` row; the next `buy_livestock` then allocates `H-001` again and writes high-water 1. Scheduled `PART-…-H-001-…` rows and lot provenance still name the old herd.

**Fix**

Seed `herdIdHighWater` (and `apiaryColonyHighWater`) from the opening collections in `buildStartingState`, and treat scheduled ids and lot provenance as herd references in `allocateHerdId`.

## F5 · MEDIUM · Notice identity is suffix-based against the live list, and the stable-id check is unused/vacuous

**Where**

- `src/farmbench/core/ids.ts#uniqueNoticeId` lines 335–340 → `#uniqueId` lines 271–280
- `src/farmbench/core/ids.ts#stableNoticeId` lines 322–327: no emitter caller
- `src/farmbench/engine/state/invariants-notice-dedup.ts#assertNoticeStableIdReemission` lines 55–78; `#noticeDedupReport` lines 18–47
- `src/farmbench/engine/tick.ts` lines 18–19 and 110–115 (env-gated, synthetic `SUMMARY-…` key)

**Chain**

`uniqueId` appends `-2`, `-3` to a base. The event-key heuristic in `noticeDedupReport` strips a trailing `-\d+`, so a suffixed twin and a legitimate numeric base are indistinguishable. The tick check only asks whether a synthetic key collides with itself, so it never inspects real notices. After a pivot that re-mints an entity id, the same base is reused and the new notice becomes `base-2` while `base` still describes the previous generation.

**Fix**

Make `stableNoticeId(eventKey)` the emitter contract (or include a generation token in the base), change the suffix delimiter to one that cannot occur in a base (e.g. `#2`), run `noticeDedupReport` over real notices by default, and drop the synthetic key.

## F6 · MEDIUM · High-water coverage is partial and there is no retirement record

**Where**

`invariants.ts#assertUniqueIds` lines 1357–1444; the only persisted id marks are `workOrderIdSequence` (1406–1412), `herdIdHighWater`/`apiaryColonyHighWater` (`invariants-livestock.ts` 626–658), `ledger.nextPostingSequence` (1253–1261), `mixingPadSpillHighWater` (`invariants-extra.ts` 3053–3122) and `housing_seq` (funds).

**Why it matters**

Per-list `Set` checks prove only that the current state is internally consistent. They cannot prove that an id was never used before, so every family without a mark is only as safe as the completeness of its local allocator.

**Fix**

Add a bounded `idHighWater` map to extended state (family → highest issued sequence), validate it in the hub against every live id, and reject any mint at or below the mark.

## F7 · MEDIUM · Many other id families are minted from array length

**Where** (representative)

- `tools/registry/field-work.ts` line 1653: `L-PASTURE-…-${state.inventory.length + 1}`
- `tools/registry/community.ts` line 944: `NB-…-${state.inventory.length + 1}`; lines 1246 (`LOAN-EQUIP`), 1738 (`RENEG`)
- `tools/registry/land-auctions.ts` line 744 (`RENEG`)
- `tools/registry/certification.ts` line 154 (`CERT`)
- `engine/compliance.ts` line 1078 (`VIOL`)
- `engine/advanced-reproduction.ts` line 188 (`SYNC`)
- `engine/intercropping.ts` line 363 (`GRAZE`, records capped at eight)
- `engine/diversified-enterprises.ts` line 655 (`AGRI`)
- `engine/farm-plan.ts` line 130 (`FARMPLAN`, cap 12)
- `engine/crop-plan.ts` line 343 (`CROPPLAN`, cap 12)
- `engine/postharvest.ts` line 385 (`POST`)
- `engine/soil-amendments.ts` lines 310/465 (`AM`)
- `tools/registry/manure.ts` line 654 (`MANURE`)
- `engine/value-added-processing.ts` line 758 (`VAL-<kind>-…-${lines.length + 1}`)
- `tools/registry/markets-specialty.ts` line 489 (`SPEC`)
- `tools/registry/advanced-systems.ts` lines 441 (`NEG`), 1722 (`FUT`)

**Chain**

Each backing array shrinks when records settle, expire or are capped (`storage-logistics.ts#consumeInventoryQuantity` 873–892; the caps cited per family), so the next mint can repeat a suffix. Where the array is retained, the id is safe; where it is bounded or consumed, it is not.

**Fix**

Convert each family to `nextSequenceAfter` with a persisted high-water, or to a once-key. Prioritise families whose ids are embedded in persisted keys (inventory lots, futures/negotiation positions, compliance violations, certifications).

## F8 · LOW · The branded twelve-kind id table is mostly unminted, and `idSequence` has no caller

**Where**

`src/farmbench/core/ids.ts` lines 4–17 and 107–111; `src/farmbench/public/core.ts` lines 43–69.

**Chain**

`createId` is called for field, herd and work order only; machine ids are hand-built; bins/parcels/contracts/policies/documents never use the table. `parseId` is called only by `idSequence`, and `idSequence` has no caller anywhere in `src/`.

**Fix**

Either route every id family through `createId`/`parseId` (making the brand real) or narrow the published table and `lat.md/core-primitives.md#Identifiers` to the kinds actually minted, and delete `idSequence` or give it a consumer.

## F9 · LOW · `effects.emit` mints numeric notice ids from `notices.length`

**Where**

`src/farmbench/engine/effects.ts` line 171: ``id: `NOTICE-${String(state.notices.length + 1).padStart(6, '0')}` ``; used by `engine/scheduler/index.ts` (lines 879–1467) and `engine/scheduler/zone-commit.ts` line 77.

**Chain**

Today `state.notices` length is non-decreasing: the only removal found (`tools/registry/community.ts` lines 1863–1884) pairs with an append, and `appendBoundedMarketNotices` refuses rather than drops. A future removal path, or a bounded notice retention, would re-mint an existing `NOTICE-0000NN` and the hub would reject the Night tick.

**Fix**

Use `stableNoticeId(eventKey)` or a persisted notice sequence instead of the array length.

## F10 · LOW · No committed fixed-seed pivot probe or id-set snapshot evidence

**Where**

`tests/unit/entity-readiness/equipment-irrigation-pivot.test.ts` line 557 and `tests/unit/tools/machinery-labour-configuration.test.ts` line 275 cover financed/starting-fleet re-buy; no test or script snapshots id sets across a sell/re-buy pivot.

**Fix**

Add a scripted `--seed 1` probe (or a property test over the allocators) that records each collection's id set at every validated tick, performs a sell/re-buy pivot, and asserts that no retired id reappears and that every persisted reference still resolves to the same generation. This is the evidence the prompt's harness was meant to produce and the one artifact this audit could not generate statically.
