# Stage 9 - Profit, invariants and repeatability

**Prompt claim.** Reconcile a fixed-seed year for `cheese` through 9,000,000c capital, processing labour, spoilage and the 8,500c/kg sale, repeat a second season to prove lines and stock persist, and report technical support and economics separately.

**Stage verdict: Partial - technically repeatable, economically not viable at the published register under the stated labour unit.**

## Economic reconciliation (source-derived arithmetic, not a run)

Basis: 1 kg of raw milk at the catalog price 42c/lb = 92.594c/kg (`catalog/data/products/livestock.json:67-79`). Labour rate `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` (`value-added-processing.ts:404`), 18 min/kg (`:61`), energy 420c/kg (`:62`), yield 0.11 (`:63`), register 8,500c/kg (`:68`).

| Component (per kg milk) | As shipped (`/60` at `:847-852`) | As the constant is named (per minute) |
|---|---|---|
| Raw input | 92.594 | 92.594 |
| Labour | 7.500 | 450.000 |
| Energy | 420.000 | 420.000 |
| Total cost | 520.094 | 962.594 |
| Revenue (0.11 x 8,500) | 935.000 | 935.000 |
| Net | **+414.906** | **-27.594** |
| Net per kg of cheese | +3,771.9 | -250.9 |
| Net per day at 120 kg capacity | +49,788.7 | -3,311.3 |
| Break-even register price | 4,728.1c/kg | 8,750.9c/kg |

The shipped charge contradicts the constant's name and the sibling convention (`DIRECT_LABOUR_CENTS_PER_HOUR = 1,800` is explicitly per hour and divides by 60, `direct-channels.ts`); 25c/min is $15/h. See CL-01.

Outlets change the result even at the shipped rate:

| Outlet | Shipped labour | Named labour |
|---|---|---|
| `sell_product` (register 8,500) | +49,788.7c/day | -3,311.3c/day |
| `sell_direct` (min(book, channel quote), CL-02) | 0 margin - book is the ceiling (book 4,728.1c/kg < 8,075c quote at 5% haircut and no premium) | -8,921c/day (pays 8,075c/kg vs book 8,750.9c/kg) |

Capital recovery at 9,000,000c: 180.8 days at the shipped `sell_product` rate (full capacity, no spoilage, no idle days), never at the named rate. One seed or one arithmetic case does not establish entity profitability; these are transformation margins only, excluding the cost of the dairy herd that produces the milk.

Spoilage: a batch unsold for 60 days loses 60% of its book value once (`SHELF_LIFE_SPOILAGE_SHARE`), then can only be disposed of at `LOT_DISPOSAL_COST_CENTS`; at the shipped margin a 60-day idle period costs more than one day of margin per batch.

## Invariants and durability

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| State invariants run each tick | `src/farmbench/engine/tick.ts#runTick` -> `assertStateInvariants` (`invariants.ts:152`) -> `assertValueAddedState` (`invariants-extra.ts:941-993`) | source-verified | PASS |
| Caps, id uniqueness, day/shelf-life bounds, sequence high-water | `invariants-extra.ts:944-993` | source-verified | PASS |
| Batch references a real line and lot | not checked | source-verified | GAP - CL-11 |
| Cash reconciles to ledger | `buildProcessingLine` and `processValueAddedBatch` recompute `cashCents` from `accountBalanceCents` (`:698-701`, `:962-965`) | source-verified | PASS |
| NAV counts the line once | `scoring.ts:824-831` (structures) | source-verified | PASS |
| Persists across tick/phase/year | lines/batches/sequence live on `extendedSystems.valueAdded`, which no year-boundary pass clears | source-verified | PASS (no reset found) |
| Second season reuses the line | day capacity key resets by `processedDayKey`; line stays owned | source-verified | PASS |
| Sold batches pruned without id reuse | `activeProcessingBatches` (`:629-639`), `batchSequence` retained (`:971`) | source-verified | PASS |

## Repeatability

A second cycle is structurally supported: the line record, structures entry and `batchSequence` persist; capacity is day-keyed, so day 366 starts at zero; a second raw lot can be processed on the same line with a higher batch id. Whether a fixed-seed 365-day run reaches a terminal state without harness faults is **not re-probed** in this audit.

## Findings

- CL-01 (High): labour unit defect changes the line's economic sign.
- CL-02 (High): direct outlet caps revenue at book value.
- CL-11 (Low): `assertValueAddedState` does not validate batch-to-line/lot references or processed-kg capacity.
