# Stage 3 — Batch processing and lot minting

## Question

Does `processValueAddedBatch` draw a real raw lot, apply the 0.045 yield, mint a
`processed_*` lot with `VAL-LOT-…`/`VAL-BATCH-…` ids and kilogram quantities, and
keep quantity and price out of caller control?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Exposed | `process_value_added_batch` (`tools/registry/value-added-processing.ts:116`), order 145.2 | source-verified | single entry, `domain: field_work`, `phase: 'M/A/E'` |
| Schema | fallback schema + `VALUE_ADDED_HANDLER_ARG_KEYS` (`input-schema-fallbacks.ts:241`) | source-verified | admits `lineId`/`line_id`, `lotId`/`lot_id`, `packaged`; no quantity/price field is honoured |
| Availability | `availableToolsForState` | source-verified | available in M/A/E with no predicate; an unowned `lineId` returns `UNKNOWN_ID` |
| Handler guard order | `valueAddedToolEntries` invoke (`:116-190`) | source-verified | checks line ownership **before** any refused-lot disposal, so a bad line id cannot destroy a lot |
| Line lookup | `valueAdded?.lines.find(id === lineId)` (`value-added-processing.ts:953`) | source-verified | `UNKNOWN_ID` when the line is not owned |
| Lot lookup | `state.inventory.find(lot.id === lotId)` (`:956`) | source-verified | `UNKNOWN_ID` when missing |
| Intake gates | `:961-1010` | source-verified | expired graded lot → `EXPIRED_PRODUCT`; `qty ≤ 0` → `INVALID_QUANTITY`; hold/quarantine/residue fail → its code; lien → `SALE_REQUIRES_LIEN_RELEASE`; unsound grade → `UNSOUND_LOT`; wrong product → `UNKNOWN_PRODUCT`; active withdrawal → `WITHDRAWAL_BLOCKED` |
| Input mapping | `rawInputProductId` (`:252`) | source-verified | `milk` → `'milk'`; butter accepts only the `milk` input (`inputAliases ['milk']`) |
| Capacity | `processedDayKey` + `processedTodayKgByLine` (`:1043-1047`) | source-verified | 180 kg raw/day; a partial pass consumes `min(sourceKg, remainingKg)` and leaves the remainder on the raw lot |
| Yield | `outputKg = Math.floor(consumedKg * profile.yieldRatio * 1000) / 1000` (`:1098`) | source-verified | 0.045 yield: 180 kg milk → 8.1 kg butter; output never exceeds the ratio |
| Unit handling | `rawLotQuantityKg` (`:268`) | source-verified | `kg` 1, `lb` 1/2.2046, `cwt` 100/2.2046; milk kg lot is accepted |
| Labour | `round(consumedKg × 9 × 25)` (`:1106`, `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` at `:403`) | source-verified | 225¢ per raw kg = 5,000¢ per output kg |
| Energy | `round(consumedKg × 260)` (`:1111`) | source-verified | 260¢ per raw kg = 5,777.8¢ per output kg |
| Packaging | `packaged` flag (`:1112-1114`) | source-verified | 3¢/raw kg, +7 shelf-life days when true |
| Cash guard | `:1116` | source-verified | `INSUFFICIENT_FUNDS` before mutation |
| Provenance | `:1123` | source-verified | `NO_PROVENANCE` when `source.valueCents ≤ 0`; output book value = discounted raw value + weaned premium + processing cost |
| Batch record | `:1160-1186` | source-verified | `VAL-BATCH-<seq>` (via `nextSequenceAfter` + persisted `batchSequence`), `lineId`, `outputLotId`, `sourceLotId`, `sourceProductId`, `sourceGrade`, `sourceValueCents`, `producedYearIndex/Day`, `shelfLifeDays 45` (52 packaged), `spoiled false`, `processedKg` |
| Output lot | `:1205-1235` | source-verified | id `VAL-LOT-<lineId>-<year>-<day>-<seq>`, `productId 'processed_butter'`, `unit 'kg'`, `quantity = outputKg`, `valueCents`, `grade`, `preProcessingGrade`, `processedFromLotId`, copied residue result |
| Raw draw | `consumeInventoryQuantity` (`storage-logistics.ts`, called at `:1149`) | source-verified | partial draws leave the raw remainder; full draws remove the source lot |
| Chain audit | `recordChainAudit` (`:1213`) | source-verified | value-added chain evidence marked complete |
| Persisted state | `extendedSystems.valueAdded.{batches,batchSequence,processedDayKey,processedTodayKgByLine}` | source-verified | day-keyed capacity; `assertValueAddedState` bounds kg by capacity |
| Night | `advanceProcessingNight` (`:1299`) | source-verified | only ages/spoils; the batch survives the minting tick |
| Observation | `get_value_added_status` `finishedLots` (`:270-315`) and `valueAddedObservation.batches` (`observe-alerts.ts:2660`) | source-verified | batch id, output lot, produced day, age, shelf life remaining, output kg/value, source grade |
| Ledger / NAV | `postLedgerEntry` once-keyed `VALUE-ADDED-COST:<batch>` (`:1189-1200`) | source-verified | `inventory` debit = `cash` credit = total processing cost; the 9,500¢ register price is **not** booked |
| Invariant | `assertValueAddedState` (`invariants-extra.ts:1030`) | source-verified | unique batch ids, day in 1..365, `shelfLifeDays ≥ 1`, processed kg finite ≤ capacity, `batchSequence ≥ highest live id` |

## Trace

- **Handler**: validates the owned line first; refuses and disposes a quality-refused
  produce/flower lot via `disposeRefusedLotForProcessing` only after that; reads
  `packaged === true`; calls `processValueAddedBatch`; echoes any caller `grade` /
  `priceCents` / `priceCentsPerKg` / `valueCents` in `ignoredArgs`.
- **Engine**: derives the consumed quantity from the raw lot and remaining capacity
  (never from caller input), floors `outputKg`, charges labour/energy/cash, consumes
  the raw lot, mints the finished lot and appends one batch.
- **Scheduler/Night**: synchronous mutation; no work order. Shelf-life ageing happens
  later in `advanceProcessingNight` (stage 4).
- **Settlement**: the only ledger entry at booking is the transformation cost
  (`inventory` debit / `cash` credit). NAV at booking is neutral (raw value transfers
  to the finished lot plus capitalised cost).
- **Caller control**: no quantity or price argument is read; the only optional flag is
  `packaged`.

## Status

- **Outcome: fully functional (source-verified)**.
- Evidence class: `source-verified` only; runtime unprobed.
- Caveat (finding M-01 / CL-05): there is **no idempotency key**. A repeated call with
  the same line/lot in another round re-executes and mints a second batch from the
  remaining raw lot, re-charging labour and energy.
- Caveat (finding M-03): `source.grade` is scored with the generic `gradeMultiplier`;
  milk grades `standard` (0.72) / `premium` (0.95) / `utility` (0.95) are not a milk
  quality ladder.
