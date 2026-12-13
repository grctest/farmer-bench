# Stage 9 - Profit, invariants and repeatability

**Prompt claim.** Reconcile a fixed-seed year for `butter` through 4,500,000c capital, processing labour, spoilage and the 9,500c/kg sale, repeat a second season to prove lines and stock persist, and report technical support and economics separately.

**Stage verdict: Partial - technically repeatable, economically not viable at the published register under the stated labour unit.**

## Economic reconciliation (source-derived, not a run)

Basis: milk 42c/lb = 92.594c/kg (`products/livestock.json:67-79`), labour 9 min/kg at 25c/min (`value-added-processing.ts:74`, `:404`), energy 260c/kg (`:75`), yield 0.045 (`:76`), register 9,500c/kg (`:81`).

| Component (per kg milk) | As shipped (`/60`) | As named (per minute) |
|---|---|---|
| Raw input | 92.594 | 92.594 |
| Labour | 3.750 | 225.000 |
| Energy | 260.000 | 260.000 |
| Total cost | 356.344 | 577.594 |
| Revenue (0.045 x 9,500) | 427.500 | 427.500 |
| Net | **+71.156** | **-150.094** |
| Net per kg butter | +1,581.2 | -3,335.4 |
| Net per day at 180 kg capacity | +12,808.1 | -27,016.9 |
| Break-even register | 7,918.8c/kg | 12,835.4c/kg |

| Outlet | Shipped labour | Named labour |
|---|---|---|
| `sell_product` | +12,808.1c/day | -27,016.9c/day |
| `sell_direct` (BL-02) | 0 margin (book 7,918.8 < 8,075 quote; pays book) | -38,559c/day (pays 8,075c/kg vs book 12,835.4c/kg) |

Capital recovery at 4,500,000c: 351.4 days at the shipped `sell_product` rate (full capacity, no spoilage, no idle days); never at the named rate. Margins exclude the dairy herd's own production cost. One arithmetic case does not establish entity profitability.

## Invariants and durability

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Invariants each tick | `tick.ts#runTick` -> `assertStateInvariants` (`invariants.ts:152`) -> `assertValueAddedState` (`invariants-extra.ts:941-993`) | source-verified | PASS |
| Caps/ids/bounds/sequence | `invariants-extra.ts:944-993` | source-verified | PASS |
| Batch references validated | not checked | source-verified | GAP - BL-11 |
| Cash reconciles to ledger | `:698-701`, `:962-965` | source-verified | PASS |
| NAV counts the line once | `scoring.ts:824-831` | source-verified | PASS |
| Persists across tick/phase/year | `extendedSystems.valueAdded` is not cleared by any year-boundary pass | source-verified | PASS |
| Second season reuses the line | day-keyed capacity reset; line retained | source-verified | PASS |
| No id reuse after pruning | `activeProcessingBatches` (`:629-639`), `batchSequence` retained (`:971`) | source-verified | PASS |

## Repeatability

A second cycle is structurally supported (owned line persists, capacity resets by day key, batch sequence advances). A fixed-seed 365-day run reaching terminal state without harness faults is **not re-probed**.

## Findings

- BL-01 (High): labour unit defect changes the economic sign.
- BL-02 (High): direct outlet capped at book value.
- BL-11 (Low): shallow value-added invariants.
