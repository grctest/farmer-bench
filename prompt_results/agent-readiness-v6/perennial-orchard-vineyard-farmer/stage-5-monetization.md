# Stage 5 — Monetization

Stage verdict: **Partially functional** (F17-01, High). Evidence: **source-verified**.

## Scope

`harvest_perennial_block` → `sell_perennial_fruit`; fruit lot grade/value, caller-price rejection, lien gate, inventory consumption, cash posting and rejection before bearing or after the annual harvest.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | harvest/sale tools registered once. | source-verified |
| Reachable | Bearing age and annual harvest prerequisites. | source-verified |
| Executed | `harvestBlock` mints lot; `sellPerennialFruitLot` settles cash. | source-verified |
| Effective | `harvestBlock:477` rejects `age < bearingAgeYears`, so four profiles cannot bear in one year (F17-01). | source-verified |
| Observable/recoverable | `NOT_BEARING` and `paybackBeyondHorizon` disclose the boundary. | source-verified |
| Settled/durable | Sale consumes lot and posts cash once; lien guard. | source-verified |
| Repeatable/economical | Strawberry (age 1) provides an in-window sale path; four named crops do not. | source-verified |

## Complete trace

- **Public tool / action and schema:** `harvest_perennial_block`, `sell_perennial_fruit`.
- **Registration and availability predicate:** `perennialBlockToolEntries`; bearing gate and annual harvest.
- **Handler:** `harvestBlock` (477) creates graded fruit lot; `sellPerennialFruitLot` consumes inventory and posts cash.
- **Engine mutation:** Lot minted only when `age >= bearingAgeYears`; `lienSaleGuard` and `consumeInventoryQuantity` enforced.
- **Scheduler / Night caller:** None; synchronous.
- **Persisted state and invariants:** Unique lot id; `assertExpansionState`.
- **Observation / alert:** `NOT_BEARING` specific code; status shows years-to-bearing.
- **Ledger / NAV / settlement:** `postLedgerEntry` credits cash once; caller price rejected.

Exact source symbols: src/farmbench/engine/perennial-blocks.ts#harvestBlock:477 / #sellPerennialFruitLot; src/farmbench/engine/lender.ts#lienSaleGuard; src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity; src/farmbench/engine/ledger.ts#postLedgerEntry.

## Positive path

Establish strawberry, harvest at age 1 and sell; assert positive fruit cash and inventory consumption.

## Negative / guard path

Establish apple/grape/peach/cherry and attempt harvest at day 365; assert `NOT_BEARING` and `paybackBeyondHorizon === true` (F17-01).

## Findings raised in this stage

F17-01. See `findings-and-fixes.md` for the ranked fix and proposed regressions.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
