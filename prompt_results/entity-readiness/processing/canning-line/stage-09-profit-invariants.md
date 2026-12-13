# Stage 9 - Profit, invariants and repeatability

**Prompt claim.** Reconcile a fixed-seed year for `canning` through 3,200,000c capital, processing labour, spoilage and the 1,200c/kg sale, repeat a second season to prove lines and stock persist, and report technical support and economics separately.

**Stage verdict: Partial - technically repeatable, economically positive only through `sell_product`.**

## Economic reconciliation (source-derived, not a run)

Basis: potato 1,200c/cwt = 26.455c/kg (`crops/potato.json`), labour 14 min/kg at 25c/min (`value-added-processing.ts:87`, `:404`), energy 310c/kg (`:88`), yield 0.9 (`:89`), register 1,200c/kg (`:104`).

| Component (per kg produce) | As shipped (`/60`) | As named (per minute) |
|---|---|---|
| Raw input | 26.455 | 26.455 |
| Labour | 5.833 | 350.000 |
| Energy | 310.000 | 310.000 |
| Total cost | 342.288 | 686.455 |
| Revenue (0.9 x 1,200) | 1,080.000 | 1,080.000 |
| Net | **+737.712** | **+393.545** |
| Net per kg canned | +819.68 | +437.27 |
| Net per day at 240 kg capacity | +177,050.9 | +94,450.8 |
| Break-even register | 380.3c/kg | 762.7c/kg |

| Outlet | Shipped labour | Named labour |
|---|---|---|
| `sell_product` | +177,050.9c/day | +94,450.8c/day |
| `sell_direct` (CN-02) | 0 margin (pays book 380.3c/kg) | 0 margin (pays book 762.7c/kg) |

Capital recovery at 3,200,000c: 18.1 days at the shipped `sell_product` rate, 33.9 days at the named rate (full capacity, no spoilage, no idle days, before the cost of growing the potato). These are transformation margins; one arithmetic case does not establish entity profitability.

Spoilage: 365-day life means a batch normally spans a year; a 60% haircut plus disposal cost applies only if it is held past the anniversary.

## Invariants and durability

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Invariants each tick | `tick.ts#runTick` -> `assertStateInvariants` (`invariants.ts:152`) -> `assertValueAddedState` (`invariants-extra.ts:941-993`) | source-verified | PASS |
| Caps/ids/bounds/sequence | `invariants-extra.ts:944-993` | source-verified | PASS |
| Batch references validated | not checked | source-verified | GAP - CN-10 |
| Cash reconciles | `:698-701`, `:962-965` | source-verified | PASS |
| NAV counts the line once | `scoring.ts:824-831` | source-verified | PASS |
| Persists across tick/phase/year | no year-boundary clear of `extendedSystems.valueAdded` | source-verified | PASS |
| Second season reuses the line | day-keyed capacity; line retained | source-verified | PASS |
| No id reuse | `activeProcessingBatches` (`:629-639`), `batchSequence` (`:971`) | source-verified | PASS |

## Repeatability

The line, structure and sequence persist; a second season can run more batches. A fixed-seed 365-day run reaching terminal state without harness faults is **not re-probed**.

## Findings

- CN-01 (High): labour unit defect.
- CN-02 (High): direct outlet capped at book value.
- CN-10 (Low): shallow value-added invariants.
