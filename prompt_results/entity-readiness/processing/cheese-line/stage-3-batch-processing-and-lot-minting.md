# Stage 3 — Batch processing and lot minting

## Question

Does `processValueAddedBatch` draw a real raw lot, apply the 0.11 yield, mint a
`processed_*` lot with `VAL-LOT-…`/`VAL-BATCH-…` ids and kg quantities, and keep
quantity and price out of caller control?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Exposed | `process_value_added_batch` (`tools/registry/value-added-processing.ts:116`), order 145.2 | source-verified | single entry; field_work; `phase: 'M/A/E'`; no placeholder |
| Schema | generated fallback schema; reads `lineId`/`line_id`, `lotId`/`lot_id`, `packaged` | source-verified | `quantity`/`price` keys are **not** honoured; price/grade keys are echoed in `ignoredArgs` |
| Availability | `availableToolsForState` | source-verified | available in M/A/E with no predicate; an unowned line returns `UNKNOWN_ID` |
| Handler | `valueAddedToolEntries` invoke | source-verified | validates the line **before** any refused-lot disposal (no side-effect on a bad line id) |
| Intake gates | `processValueAddedBatch` (`value-added-processing.ts:945`) | source-verified | graded expiry → `EXPIRED_PRODUCT`; qty ≤0 → `INVALID_QUANTITY`; quarantine/withdrawal/residue/lien/unsound/unknown product refused before mutation |
| Input mapping | `rawInputProductId` (`:252`) | source-verified | cheese accepts `milk` only (input aliases `['milk']`) |
| Capacity | `processedDayKey` + `processedTodayKgByLine` (`:1066`) | source-verified | daily 120 kg raw; excess stays on the raw lot for a later pass |
| Yield | `outputKg = floor(consumedKg * 0.11 * 1000) / 1000` (`:1129`) | source-verified | 120 kg raw → 13.2 kg cheese; output never exceeds the yield ratio |
| Labour / energy | `:1150`; `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` (`:403`) | source-verified | labour `round(kg × 18 × 25)` = 450¢/kg; energy 420¢/kg; `packaged` adds 3¢/kg and +7 shelf-life days |
| Cash guard | `:1159` | source-verified | `INSUFFICIENT_FUNDS` before any mutation |
| Provenance | `:1168` | source-verified | `NO_PROVENANCE` when `source.valueCents ≤ 0`; value booked = discounted raw value + weaned premium + processing cost |
| Batch record | `:1204` | source-verified | `VAL-BATCH-<seq>` (monotone via `nextSequenceAfter` + persisted `batchSequence`), `lineId`, `outputLotId`, `sourceLotId`, `sourceGrade`, `sourceValueCents`, `producedYearIndex/Day`, `shelfLifeDays 60`, `spoiled false`, `processedKg` |
| Output lot | `:1205` | source-verified | id `VAL-LOT-<lineId>-<year>-<day>-<seq>`, `productId 'processed_cheese'`, `unit 'kg'`, `quantity = outputKg`, `valueCents`, `grade`, `preProcessingGrade`, `processedFromLotId`, copied residue test |
| Raw draw | `consumeInventoryQuantity` (`:1197`) | source-verified | partial draws leave the raw remainder; full draws remove the raw lot |
| Chain audit | `recordChainAudit` (`:1238`) | source-verified | writes the value-added chain evidence for the batch |
| Persisted state | `extendedSystems.valueAdded.{batches,batchSequence,processedDayKey,processedTodayKgByLine}` | source-verified | counters are day-keyed; `assertValueAddedState` caps kg at the line capacity |
| Night caller | not needed for minting; `advanceProcessingNight` only ages/spoils | source-verified | batch survives a tick |
| Observation | `get_value_added_status` finishedLots + `valueAddedObservation.batches` | source-verified | batch id, output lot, produced day, age, shelf life remaining, output kg/value, source grade |
| Ledger / NAV | `postLedgerEntry` `VALUE-ADDED-COST:<batch>` (`:1220`) | source-verified | inventory debit = cash credit = total processing cost; the register price is **not** booked |
| Invariant | `assertValueAddedState` | source-verified | batch ids unique, days in range, processed kg finite and ≤ capacity, `batchSequence` ≥ highest live id |

## Trace

- **Handler**: validates owned `lineId`; refuses a quality-refused lot via
  `disposeRefusedLotForProcessing` only after the line check; passes `packaged === true`.
- **Engine**: `processValueAddedBatch` derives quantity from the lot and remaining capacity,
  never from caller input; `price`/`grade` arguments are ignored and reported in `ignoredArgs`.
- **Scheduler/Night**: synchronous mutation; no work order. Shelf-life ageing happens later in
  `advanceProcessingNight` (stage 4).
- **Settlement**: the only ledger entry at booking is the transformation cost
  (`inventory` debit / `cash` credit, keyed by batch id). NAV at booking is neutral; the
  output lot carries book value, not the 8,500¢/kg register price.
- **Caller control**: no `quantity`/`price` argument is read; the only optional mutation flag is
  `packaged`.

## Status

- **Outcome: fully functional (source-verified)**.
- Evidence class: `source-verified` only; runtime unprobed.
- Caveat (finding F-01): the batch has no persisted idempotency key, so a retry in a later
  round without a dispatcher `callId` re-executes and can mint a second batch from the
  remaining raw lot.
- Caveat (finding F-03): the finished lot's grade is the static `artisan` label unless the raw
  grade multiplier is below 1, and the register price ignores the finished grade.

