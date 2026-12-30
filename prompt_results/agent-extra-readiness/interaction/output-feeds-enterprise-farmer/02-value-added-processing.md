# 02 — Value-added processing

## Question

Does one input lot become one output and get consumed exactly once through
`processValueAddedBatch`?

## Contract

- Tool endpoint: `process_value_added_batch` in
  `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries`
  (`order: 145.2`), which calls
  `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` at line 145.
- Input gate accepts only the profile's `inputProductId`/`inputAliases`
  (`PROCESSING_LINES`), requires positive provenance (`NO_PROVENANCE`), refuses
  expired/hold/withdrawal/lien/unsound lots before mutation, and consumes only
  `min(sourceQuantityKg, remainingKg)`.
- Consumption is through
  `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` (call at
  `value-added-processing.ts:1149`), so the source lot is decremented once (and removed
  when fully consumed).
- The output lot is `processed_<kind>`, `unit: 'kg'`, `valueCents` = consumed source
  value × source-grade factor + labour + energy (+ packaging), and carries
  `processedFromLotId`.
- Tool registry's value-added entries are exposed through
  `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries`.

## Evidence (`--seed 1`)

Probe: `probes/probe-02-value-added.seed1.ts` →
`probes/probe-02-value-added.seed1.json`.

1. Built `canning` line (`build_processing_line` → `OK`, id `VAL-canning-0-1-1`,
   capital 3,200,000 c).
2. Processed `L-RAW-TOMATO` (100 kg, value 20,000 c, grade A) through
   `process_value_added_batch`:
   - `VAL-BATCH-1`, consumed 100 kg, output 90 kg (`yieldRatio 0.9`), cost 66,000 c
     (labour 35,000 + energy 31,000), output value 86,000 c, `sourceValueCents: 20000`.
   - Source lot is gone (`sourceRemoved: true`); exactly one `VAL-LOT-*` lot exists.
   - Cash fell by exactly 66,000 c; ledger got one `VALUE-ADDED-COST:VAL-BATCH-1`
     posting; one batch record in `extendedSystems.valueAdded.batches`.
3. Reprocessing the consumed source (`L-RAW-TOMATO`) returns
   `NOT_FOUND` (`rawCode: UNKNOWN_ID`).
4. Reprocessing the output lot as an input returns `UNKNOWN_PRODUCT`.
5. A 0.0001 kg raw lot returns `INVALID_QUANTITY` and leaves the source intact (no
   zero-quantity output minted).
6. Partial capacity: a 300 kg source into a 240 kg/day line after 100 kg was already
   used consumes 140 kg (`VAL-BATCH-2`), leaves a positive 160 kg raw remainder worth
   32,000 c, and a same-day retry returns `CAPACITY_EXCEEDED` with remaining capacity 0.
7. `get_value_added_status` reports each batch and finished lot, with the register
   price (1,200 c/kg) and expected gross revenue; `get_observation.lineage` pairs
   source → output (`L-RAW-TOMATO` → `VAL-LOT-VAL-canning-0-1-1-0-1-1`).
8. `sell_direct` on `processed_canning` settled 10 kg at 1,332 c/kg (1,200 base +
   standing premium) for 13,320 c and reduced the lot to 80 kg.

## What works

- Source is consumed exactly once through the shared inventory helper; no double
  consumption.
- One output lot is minted with conserved booked value plus posted transformation cost.
- The source lot cannot be reprocessed; the output cannot be processed as raw input.
- Capacity is respected; partial passes leave a positive remainder.
- Cost and settlement are ledger-backed and observable.

## What is broken / missing for an AI agent

1. **`process_value_added_batch` does not return `outputLotId`.** The result `data`
   carries the batch id (`id`), `sourceLotId`, quantities and values, but not the minted
   lots id. The agent must call `get_value_added_status` or `get_inventory` before it
   can sell. This is an extra round trip on every batch and a step where a weaker agent
   can lose track of the output. See finding F3.
2. **`NO_PROVENANCE` is not a registered tool result code.** A zero-value raw lot returns
   the engine code `NO_PROVENANCE`, which the dispatcher converts to `HARNESS_ERROR`
   (probe 06). See finding F1.
3. **Source-grade haircut is a silent write-down.** `sourceGradeFactor = gradeMultiplier(source.grade)`
   can reduce `consumedValueCents` below the source's booked value (e.g. a C-grade lot),
   but no `losses`/`inventory` ledger entry recognises the difference. Not a mint; it is
   an accounting asymmetry that makes NAV fall without an expense. See finding F5.

## Verdict

**Works functionally; needs the observability and boundary-code fixes above.**

