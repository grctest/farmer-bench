# Stage 9 - Profit, invariants and repeatability

**Prompt claim.** Reconcile a fixed-seed year for `freezing` through 5,600,000c capital, processing labour, spoilage and the 1,500c/kg sale, repeat a second season to prove lines and stock persist, and report technical support and economics separately.

**Stage verdict: Partial - technically repeatable, economically positive only through `sell_product`.**

## Economic reconciliation (source-derived, not a run)

Basis: potato 26.455c/kg, labour 6 min/kg at 25c/min (`value-added-processing.ts:110`, `:404`), energy 480c/kg (`:111`), yield 0.97 (`:112`), register 1,500c/kg (`:127`).

| Component (per kg produce) | As shipped (`/60`) | As named (per minute) |
|---|---|---|
| Raw input | 26.455 | 26.455 |
| Labour | 2.500 | 150.000 |
| Energy | 480.000 | 480.000 |
| Total cost | 508.955 | 656.455 |
| Revenue (0.97 x 1,500) | 1,455.000 | 1,455.000 |
| Net | **+946.045** | **+798.545** |
| Net per kg frozen | +975.30 | +823.24 |
| Net per day at 300 kg capacity | +283,813.5 | +239,563.5 |
| Break-even register | 564.9c/kg | 729.4c/kg |

| Outlet | Shipped labour | Named labour |
|---|---|---|
| `sell_product` | +283,813.5c/day | +239,563.5c/day |
| `sell_direct` (FZ-02) | 0 margin (pays book 524.7c/kg) | 0 margin (pays book 676.76c/kg) |

Capital recovery at 5,600,000c: 19.7 days shipped, 23.4 days named (full capacity, no spoilage, no idle days, before the cost of growing the potato). Transformation margins only; one arithmetic case does not establish entity profitability.

## Invariants and durability

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Invariants each tick | `tick.ts#runTick` -> `assertStateInvariants` (`invariants.ts:152`) -> `assertValueAddedState` (`invariants-extra.ts:941-993`) | source-verified | PASS |
| Caps/ids/bounds/sequence | `invariants-extra.ts:944-993` | source-verified | PASS |
| Batch references validated | not checked | source-verified | GAP - FZ-10 |
| Cash reconciles | `:698-701`, `:962-965` | source-verified | PASS |
| NAV counts the line once | `scoring.ts:824-831` | source-verified | PASS |
| Persists across tick/phase/year | no year-boundary clear | source-verified | PASS |
| Second season reuses the line | day-keyed capacity; line retained | source-verified | PASS |
| No id reuse | `activeProcessingBatches` (`:629-639`), `batchSequence` (`:971`) | source-verified | PASS |

## Repeatability

The line, structure and sequence persist, so a second season can run more batches. A fixed-seed 365-day run reaching terminal state without harness faults is **not re-probed**.

## Findings

- FZ-01 (High): labour unit defect.
- FZ-02 (High): direct outlet capped at book value.
- FZ-10 (Low): shallow value-added invariants.
