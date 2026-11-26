# Stage 7 — Harvest and grade (`grape`)

**Verdict: Partially functional.** Grading and lot minting work; two collision defects remain.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| ≥0.85 US No. 1 / ≥0.7 US No. 2 / else sample; factors 1/0.85/0.65 | S | `perennial-blocks.ts:467–474` | pass |
| `FRUIT-<fieldId>-<year>` lot, integer lb, value from grade | S | `perennial-blocks.ts:458–486` | pass |
| Age gate and same-year double-harvest guard | S | `perennial-blocks.ts:449–453` | pass for a stable block |
| Score/advisory bounded to `MAX_BLOCK_YIELD_HISTORY = 4` | S | `perennial-blocks.ts:156`, `:411–431` | pass |
| Advisory record then harvest same year → `ALREADY_HARVESTED` | S | `perennial-blocks.ts:414`, `:451` | fail P-02 |
| Remove/re-establish/harvest same year → duplicate lot id | S | `perennial-blocks.ts:593–598`, `:236`, `:480`; `invariants.ts:1014–1017` | fail P-03 |

## Trace

`harvest_perennial_block` → `registry/perennial-blocks.ts:166–178` → `harvestBlock` (age, double-harvest, factor, training yield factor, quantity, grade, value, `recordBlockYield`, lot append) → no ledger at harvest, no work order (P-07) → result advertises `saleRedirect: ['sell_perennial_fruit']` (`perennial-blocks.ts:500`) → inventory lot enters NAV at book value → invariants on history and unique lot ids. A low grade is priced at 0.65× and cannot be upgraded by a caller price; an advisory same-year record is not recoverable until the next year.
