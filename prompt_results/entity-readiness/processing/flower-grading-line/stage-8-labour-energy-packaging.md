# Stage 8 — Labour, energy and packaging costs

Verifies costs post from source rates and reach NAV.

| Claim | Evidence | Class |
|---|---|---|
| Per-batch labour/energy | grading: `POSTHARVEST_LABOUR_CENTS_PER_MINUTE=30`, `energyCentsPerKg` (`postharvest.ts:444-451`); value-added: 25¢/min + energy (`value-added-processing.ts:659-666`) | source-verified |
| Ledger posting | `postLedgerEntry(labor/utilities/cash)` (`postharvest.ts:520-529`), `postLedgerEntry(inventory/cash)` (`value-added-processing.ts:723-742`) | source-verified |
| Recurs per batch/tick | each `process_harvest_lot`/`process_value_added_batch` posts; night spoilage is cash-neutral | source-verified |
| NAV includes costs | `engine/scoring.ts#computeNav` reads inventory values and `structures` (`:559`) | source-verified |
| No zero-cost caller label | handlers accept only ids; rates are constants/profile fields | source-verified |
| Packaging consumable not separately posted | bouquet line has no packaging account leg (note, not a defect) | source-verified |

**Trace:** tool → handler → rate constants/profile → `postLedgerEntry` → `finance.cashCents` → NAV.
**Verdict:** PASS with note — labour/energy/capital are posted; packaging is folded into the line's cost band.
