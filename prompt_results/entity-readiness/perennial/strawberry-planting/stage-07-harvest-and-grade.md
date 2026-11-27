# Stage 7 — Harvest and grade (`strawberry`)

**Verdict: Partially functional.** In-year grading and lot minting work; two collisions remain.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| ≥0.85 / ≥0.7 / sample; factors 1/0.85/0.65 | S | `perennial-blocks.ts:467–474` | pass |
| `FRUIT-<fieldId>-<year>` lot, integer lb | S | `perennial-blocks.ts:458–486` | pass |
| One-year gate permits in-year harvest | S | `perennial-blocks.ts:449–450` with bearing 1 | pass |
| Double-harvest guard | S | `perennial-blocks.ts:451–453` | pass for stable block |
| Score/advisory bounded to 4 | S | `perennial-blocks.ts:156`, `:411–431` | pass |
| Advisory record blocks same-year harvest | S | `perennial-blocks.ts:414`, `:451` | fail P-02 |
| Remove/re-establish/harvest duplicates lot id | S | `perennial-blocks.ts:593–598`, `:236`, `:480`; `invariants.ts:1014` | fail P-03 |

## Trace

`harvest_perennial_block` → `registry/perennial-blocks.ts:166–178` → `harvestBlock` (age gate passes for `age = 1`, history guard, factor, training factor, quantity, grade, value, `recordBlockYield`, lot append) → no ledger, no work order (P-07) → result advertises `saleRedirect: ['sell_perennial_fruit']` (`:500`) → inventory NAV at book value → invariants on history and unique lots. Low grade priced at 0.65×; advisory same-year record unrecoverable in-year.
