# Stage 7 — Harvest and grade (`apple`)

**Stage verdict: Partially functional.** Harvest grading, lot minting and the age gate are implemented; two state-collision defects block a correct second operation.

## Evidence matrix

| Claim | Class | Source symbol / location | Result |
|---|---|---|---|
| Grade thresholds ≥0.85 US No. 1 / ≥0.7 US No. 2 / else sample | S | `src/farmbench/engine/perennial-blocks.ts#harvestBlock:467–474` | pass |
| Grade factors 1 / 0.85 / 0.65 | S | `src/farmbench/engine/perennial-blocks.ts:473–474` | pass |
| Lot `FRUIT-<fieldId>-<year>` with integer lb quantity and book value | S | `src/farmbench/engine/perennial-blocks.ts:458–486` | pass |
| Age gate and no double harvest | S | `src/farmbench/engine/perennial-blocks.ts:449–453` | pass for a stable block |
| Yield score and `advisory` flag bounded to `MAX_BLOCK_YIELD_HISTORY = 4` | S | `src/farmbench/engine/perennial-blocks.ts#recordBlockYield:411–431`, `:156` | pass |
| Advisory `record_block_yield` in the same year blocks the real harvest | S | `recordBlockYield:414` ignores `advisory`; `harvestBlock:451` checks `yieldHistory.at(-1)?.year` | **fail P-02** |
| Remove → re-establish → harvest same year duplicates lot id | S | `removeBlock:593–598` clears block; `establishBlock:236` resets history; `harvestBlock:480` constructs a fixed id with no duplicate check; `invariants.ts:1014–1017` enforces unique lot ids | **fail P-03** |

## Full trace

- **Tool/action** — `harvest_perennial_block` (order 150.5, `field_work`, `M/A/E`), `fieldId|field_id`; `record_block_yield` (order 150.6) accepts `yieldScore`.
- **Registration/availability** — both single entries; `record_block_yield` is `M/A/E` and not gated on bearing age, so an agent can call it on a juvenile block.
- **Handler** — `registry/perennial-blocks.ts:166–178` and `:209–225`; the record tool always passes `advisory = true` at `:218`.
- **Engine mutation** — `harvestBlock` appends one non-advisory history record and one inventory lot; no ledger posting occurs at harvest (value is a book mark on the lot).
- **Scheduler/Night** — no work order; no crew capacity charge (P-07).
- **Observation** — the result advertises `saleRedirect: ['sell_perennial_fruit']` (`perennial-blocks.ts:500`); grade and quality factor are returned in `data`.
- **Ledger/NAV** — lot `valueCents` is `round(quantityLb × priceCentsPerLb × gradeFactor)`; inventory lots enter NAV through the inventory bucket, which is subject to forced-liquidation haircuts in scoring.
- **Invariants** — `yieldHistory` score 0–1 and length ≤4 (`invariants-extra.ts:391–395`); unique inventory ids (`invariants.ts:1014`).

A low grade is recoverable in the sense that the lot still exists and is priced at 0.65×; it cannot be upgraded by a caller price. An advisory record made in the same year is **not** recoverable within that year (P-02).
