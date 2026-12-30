# 06 — No double mint

## Question

Can the processed output be sold again as the original lot, can the source be
reprocessed, and are the sale gates consistent across outlets?

## Contract and live callers

- Source reprocessing: `processValueAddedBatch` looks up the source lot; a fully
  consumed source is gone (`UNKNOWN_ID` → boundary `NOT_FOUND`). `processHarvestLot`
  refuses any lot stamped graded (`ALREADY_GRADED`, postharvest.ts line 560).
- Output resale: value-added output has a different product id (`processed_<kind>`) and
  is priced by `finishedGoodPriceCentsPerKg`; a graded lot is priced by
  `gradedLotPriceCentsPerKg` and gated by `gradedLotSaleGate`.
- Sale gates:
  - `gradedLotSaleGate` (`src/farmbench/engine/value-added-processing.ts`, line 486):
    expiry + withdrawal.
  - `gradedLotSettlementBlock` (line 532) is the structured wrapper used by
    `src/farmbench/engine/markets.ts:1013`, `src/farmbench/engine/market-system.ts:1720`
    and `src/farmbench/tools/registry/logistics.ts:1616`.
  - `finishedGoodSaleGate` (line 667): spoilage/expiry, `traceabilityComplete`, inherited
    withdrawal and source-herd withdrawal.
  - `lotSettlementGuard` (`src/farmbench/tools/settlement-guard.ts`, line 56) defaults
    `graded: true` and is called from `community.ts:617, 1514`, `markets.ts:270, 1234`,
    `logistics.ts:1631`, `markets-tool-sell-spot.ts:447`,
    `markets-specialty.ts:1004`, among others.
- Live-caller parity checked for every path that calls `finishedGoodSaleGate`:
  `markets.ts` (checks `gradedLotSaleGate` at lines 228 and 1480),
  `market-channels.ts` (line 893), `community.ts` (line 418),
  `markets-specialty.ts` (guarded by `lotSettlementGuard` with graded default true at
  line 986), `markets.ts:270` (`lotSettlementGuard`).

## Evidence (`--seed 1`)

Probes: `probes/probe-06-no-double-mint.seed1.ts` →
`probes/probe-06-no-double-mint.seed1.json`; `probes/probe-02-value-added.seed1.ts`;
`probes/probe-03-postharvest.seed1.ts`.

### Source cannot be reprocessed

- Value-added: reprocessing `L-RAW-TOMATO` after full consume → `NOT_FOUND`
  (`rawCode: UNKNOWN_ID`), probe 02.
- Post-harvest: reprocessing the graded lot hits the engine refusal, surfaced as
  `HARNESS_ERROR` because `ALREADY_GRADED` is unregistered (probe 03).
- Re-running on the consumed raw id → `NOT_FOUND`.

### Output cannot be re-sold as the original lot

- Value-added output (`processed_canning`) cannot be fed back into a processing line:
  `UNKNOWN_PRODUCT` (probe 02).
- Full sale of the processed output via `sell_product` removes the lot; the second sale
  returns `INSUFFICIENT_INVENTORY` (probe 06).
- A graded corn lot settles once at `sell_spot` (`OK`, 97 kg, revenue 22,892 c), then
  the lot is gone (probe 07).
- Expired graded potato is refused at both `sell_direct` (`direct_local` → `EXPIRED_PRODUCT`)
  and `sell_spot` (`EXPIRED_PRODUCT`); disposal then removes it (probe 06). No outlet
  bypass was observed.

### Suspected seam: "blocked graded output settles at a `finishedGoodSaleGate`-only outlet"

**Not reproduced.** Every live sale/consumption outlet that calls `finishedGoodSaleGate`
also calls `gradedLotSaleGate` either directly or through `lotSettlementGuard` (graded
default true); the elevator ticket path calls `gradedLotSettlementBlock`. In probe 06 the
expired graded lot was refused at both the direct channel and the eligibility-gated spot
outlet. The only outlet we could not execute end-to-end is `settle_specialty_contract`
(needs a programme contract) — its source path at
`src/farmbench/tools/registry/markets-specialty.ts` calls `lotSettlementGuard` with
`graded: true`, so the gate is present.

### Provenance seam: source herd is lost once the source lot is deleted

**Reproduced.** Probe 06 consumes a raw milk lot `L-RAW-MILK` carrying
`sourceHerdId: 'H-001'` into cheese:

- the output lot `VAL-LOT-VAL-cheese-0-1-1-0-1-1` carries `processedFromLotId` but no
  `sourceHerdId`;
- `lotSourceHerdIds(output, state.inventory)` returns `[]` once the source is gone;
- `get_observation.lineage` reports the source/output pair but has no `sourceHerdIds`;
- `finishedGoodSaleGate` and `gradedLotSaleGate` both return `null`.

So the withdrawal check at sale cannot identify the herd and (for `processed_*`) treats
empty lineage as clean. `processHarvestLot` has the same omission for graded output
(`sourceLotId` is copied, `sourceHerdId` is not), and `gradedLotSaleGate` reads only
`lot.sourceHerdId`. See finding F2.

### Boundary code seam

Probe 06 triggers:
- zero-value lot → `process_value_added_batch` → `HARNESS_ERROR` (`NO_PROVENANCE`);
- invalid unit lot → `process_harvest_lot` → `HARNESS_ERROR` (`INVALID_UNIT`);
- contract-gated graded potato at `sell_spot` / `sell_direct` → `HARNESS_ERROR`
  (`NO_CONTRACT`).

All four codes are absent from `src/farmbench/tools/tool-codes.ts`; the dispatcher turns
any unregistered code into `HARNESS_ERROR` (`dispatcher.ts` around line 1615) and records
a harness fault. See finding F1.

## What works

- Source is gone after full consumption; reprocessing is impossible.
- Output is a distinct product; it cannot be laundered back into raw input.
- Full settlement removes the lot; repeat sale is refused (`INSUFFICIENT_INVENTORY`).
- Expired graded lots are refused at direct and spot outlets and can be disposed.
- Sale gate parity holds across all inspected outlets.

## What is broken / missing for an AI agent

1. Unregistered refusal codes turn valid refusals into `HARNESS_ERROR` (F1).
2. Source-herd provenance is lost after the source lot is deleted; both gates and
   observation lineage lose the herd link (F2).
3. `process_value_added_batch` result omits the output lot id (F3).

## Verdict

**Core anti-double-mint invariants work. The provenance seam and boundary-code
classification are real defects; the alleged `finishedGoodSaleGate`-only bypass is not
present in the current tree.**

