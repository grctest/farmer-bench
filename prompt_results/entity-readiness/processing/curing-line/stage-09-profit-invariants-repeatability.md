# Stage 9 - Profit, invariants and repeatability

**Prompt claim.** Reconcile a fixed-seed year for `curing` through 6,800,000c capital, processing labour, spoilage and the 3,000c/kg sale, repeat a second season to prove lines and stock persist, and report technical support and economics separately.

**Stage verdict: Partial - technically repeatable, economically positive only through `sell_product`.**

## Economic reconciliation (source-derived, not a run)

Basis: pork 75c/lb = 165.347c/kg (`products/livestock.json:99-106`), labour 22 min/kg at 25c/min (`value-added-processing.ts:133`, `:404`), energy 540c/kg (`:134`), yield 0.72 (`:135`), register 3,000c/kg (`:151`).

| Component (per kg meat) | As shipped (`/60`) | As named (per minute) |
|---|---|---|
| Raw input | 165.347 | 165.347 |
| Labour | 9.167 | 550.000 |
| Energy | 540.000 | 540.000 |
| Total cost | 714.514 | 1,255.347 |
| Revenue (0.72 x 3,000) | 2,160.000 | 2,160.000 |
| Net | **+1,445.486** | **+904.653** |
| Net per kg cured | +2,007.62 | +1,256.46 |
| Net per day at 90 kg capacity | +130,093.7 | +81,418.8 |
| Break-even register | 993.0c/kg | 1,743.5c/kg |

| Outlet | Shipped labour | Named labour |
|---|---|---|
| `sell_product` | +130,093.7c/day | +81,418.8c/day |
| `sell_direct` (CU-02) | 0 margin (pays book 1,007.6c/kg) | 0 margin until the channel quote drops below book 1,743.5c/kg |

Capital recovery at 6,800,000c: 52.3 days shipped, 83.5 days named (full capacity, no spoilage, no idle days, before the cost of raising the animal). Transformation margins only; one arithmetic case does not establish entity profitability.

Spoilage: a 90-day shelf life with a 60% haircut plus disposal cost if held past it; the cure-deadline notice gives a 7-day warning.

## Invariants and durability

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Invariants each tick | `tick.ts#runTick` -> `assertStateInvariants` (`invariants.ts:152`) -> `assertValueAddedState` (`invariants-extra.ts:941-993`) | source-verified | PASS |
| Caps/ids/bounds/sequence | `invariants-extra.ts:944-993` | source-verified | PASS |
| Batch references validated | not checked | source-verified | GAP - CU-11 |
| Cash reconciles | `:698-701`, `:962-965` | source-verified | PASS |
| NAV counts the line once | `scoring.ts:824-831` | source-verified | PASS |
| Persists across tick/phase/year | no year-boundary clear | source-verified | PASS |
| Second season reuses the line | day-keyed capacity; line retained | source-verified | PASS |
| No id reuse | `activeProcessingBatches` (`:629-639`), `batchSequence` (`:971`) | source-verified | PASS |

## Repeatability

The line, structure and sequence persist, so a second season can run more batches. A fixed-seed 365-day run reaching terminal state without harness faults is **not re-probed**.

## Findings

- CU-01 (High): labour unit defect.
- CU-02 (High): direct outlet capped at book value.
- CU-11 (Low): shallow value-added invariants.
