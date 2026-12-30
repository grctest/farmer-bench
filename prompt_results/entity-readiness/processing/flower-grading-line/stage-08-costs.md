# Stage 8 — Labour, energy and packaging costs

## Question

Are per-batch labour, cooling energy and packaging posted through `postLedgerEntry` from
persisted batch size and published rates, do costs recur on live ticks or per batch, are
they included in `computeNav`/`scoreFarmRun`, and can a caller supply a zero-cost label?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Bench labour rate | `postharvest.ts#POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30` (`:207`) | source-verified | `labourCents = round(labourMinutesPerKg × consumedKg × 30)` (no `/60`) |
| Bench energy | `POSTHARVEST_LINES.flower_grading.energyCentsPerKg = 2` | source-verified | `energyCents = round(2 × consumedKg)` |
| Bench ledger posting | `processHarvestLot` (`:700`) | source-verified | `postLedgerEntry`: `labor` debit + `utilities` debit / `cash` credit; premium as `inventory` debit / `other_income` credit |
| Bench build capital | `POSTHARVEST_LINES.flower_grading.capitalCents = 350_000` | source-verified | `buildPostharvestLine` posts `equipment` debit / `cash` credit; structure `resaleValueCents = 350_000` |
| Value-added labour | `value-added-processing.ts#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` | source-verified | `round(consumedKg × labourMinutesPerKg × 25)` |
| Value-added energy | `PROCESSING_LINES.bouquet.energyCentsPerKg = 60` | source-verified | `round(consumedKg × 60)` |
| Packaging | `PACKAGING_COST_CENTS_PER_KG = 3` | source-verified | only when `packaged === true`; posted inside the single value-added cost entry; no packaging on the flower bench (FG-07) |
| Cost recurrence | per batch / per pass | source-verified | labour + energy charged synchronously on every pass; cooler has its own nightly energy via infrastructure; line has no per-tick idle cost |
| Ledger keying | `VALUE-ADDED-COST:<batch>` | source-verified | once-keyed; a partial raw lot split mints a new batch id and new cost entry |
| NAV inclusion | `src/farmbench/engine/scoring.ts#computeNav` (`:1141`), `#computeDetailedNav` (`:2045`) | source-verified | structures bucket counts the line structure; `inventory` carries the capitalised cost; ledger expense accounts reduce equity |
| Zero-cost label | handler arg reads | source-verified | no cost/rate argument exists on `process_harvest_lot`/`process_value_added_batch`; a caller cannot supply a zero-cost label |

## Trace

- Every bench pass posts labour + energy from the consumed kg (derived from the persisted lot
  and remaining capacity), never from caller input.
- On a full pass the ledger is balanced with the cash credit; the 15 % value premium is
  booked as `inventory` debit / `other_income` credit.
- The cooler has separate base energy/handling constants
  (`FLOWER_COOLER_BASE_ENERGY_CENTS_PER_DAY = 900`, `FLOWER_COOLER_BASE_HANDLING_CENTS_PER_DAY = 200`).

## Status

- **Outcome: fully functional (source-verified)** for posting labour/energy from source truth
  and NAV inclusion; packaging is not modelled on the flower bench (FG-07) and the bench's
  cost exceeds its premium (FG-03).
- Evidence class: `source-verified` only; runtime unprobed.

