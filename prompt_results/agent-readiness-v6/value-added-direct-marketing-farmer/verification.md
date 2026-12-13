# Verification - value-added-direct-marketing-farmer

## Fixed setup

Seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon
365 days. **Runtime not re-probed** (no dispatcher probe authorized). No test suite or
full check chain was run, per the batch rules.

## Verified (source-verified)

- One registration each for `build_processing_line`, `process_value_added_batch`,
  `get_value_added_status`, `dispose_expired_finished_good`,
  `build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status`,
  `sell_direct`, `sell_product`, `sign_marketing_contract`, `place_limit_order`,
  `sign_specialty_contract`, `file_specialty_document`, `record_isolation`,
  `sample_lot`, `settle_specialty_contract` (registration grep).
- Lines post capital to `equipment`, append NAV-bearing `structures`, enforce one
  line per kind and caps, and expose capacity (`buildProcessingLine`,
  `buildPostharvestLine`).
- Batches consume real source lots, enforce capacity/cash/withdrawal/provenance, apply
  yield and costs, mint positive `processed_*` kg lots with no unposted margin, and
  record chain audit (`processValueAddedBatch`).
- Postharvest lots are graded from lot truth, dated, premium-balanced and collision
  safe (`processHarvestLot`, `postharvestProduceGrade`).
- Night applies one shelf-life haircut with a balanced write-down and leaves spoiled
  lots observable (`advanceProcessingNight`).
- Finished-good outlets all enforce `finishedGoodSaleGate`, including spoilage
  (`markets-specialty.ts:970`, `market-channels.ts:874`, `markets.ts:228`,
  `market-system.ts:1613`, `community.ts:451`) - F10-01 is resolved.
- Caller price marks are rejected or echoed; register prices are engine-owned.
- Contract collections settle at Night (`marketing-contracts.ts:1021`); specialty
  cleanout/refuge/IP gates are live (`specialty-contracts.ts:1238,1253`,
  `markets-specialty.ts:1384`).
- `sell_structure` leaves `valueAdded.lines`/`postharvest.lines` intact after selling
  their structure (VA-04).

## Not verified

- Any runtime outcome or profitability (not re-probed).
- A fixed-seed 365-day value-added payback for any line.
- The `manage_livestock collect unit:kg` supply path line by line.
- Year-boundary durability of batches and finished lots in a live run.

## Queries used

- Registration grep for every persona tool name.
- `grep` for `finishedGoodSaleGate|FinishedGoodSaleBlockWithSpoilage` across
  `src/farmbench`.
- `grep` for `directCapacityRemaining|identityPreservedSettlementCents|cleanoutComplete|refugeComplianceMet`
  call sites and `settleDueCollections|signForwardContract`.
- `grep` for `DUPLICATE_BATCH` and `settledYearIndex` / `settledDay`.
- Direct reads of `value-added-processing.ts` (lines, processing, sale gate, Night),
  `postharvest.ts` (lines, processing, Night), `registry/value-added-processing.ts`,
  `registry/markets.ts` (finished-good sale), `registry/structures.ts`
  (`structureInUse`, sale), `registry/markets-specialty.ts` (finished-good gate).

## Environment

Workspace `/workspace/farmer-bench` was fully readable; no EIO was encountered.
`lat search` returned no results in this environment, so direct reads and `grep` were
used.

## Evidence summary

The processing-to-sale loop is implemented with real costs, provenance, capacity,
spoilage and outlet gates; F10-01 is fixed in current source. The material defect is
the decoupled structure sale (VA-04), and payback remains unevidenced.
