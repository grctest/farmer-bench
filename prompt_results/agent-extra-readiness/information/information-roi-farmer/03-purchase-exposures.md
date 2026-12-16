# Stage 3 — Purchase exposures

Question: are `buy_sensor`, `subscribe`, `scout_field_visit` and `run_strip_trial` exposed, routed and real cash debits under `--seed 1`?

## What works

- All four are registered in `infoEconomyToolEntries` and dispatched by `src/farmbench/runner/dispatcher.ts#invokeTool` (source-verified).
- Each posts a balanced ledger entry through `src/farmbench/engine/ledger.ts#postLedgerEntry` and recomputes cash: `buy_sensor` (debit `equipment`), `subscribe` (debit `professional_fees`), `scout_field_visit` (scouting cost via `scoutingCostCents`), `run_strip_trial` (`STRIP_TRIAL_BASE_FEE_CENTS + STRIP_TRIAL_CENTS_PER_ACRE_REPLICATE * acres * replicates`).
- Each refuses insufficient cash and owner-hour overflow, and each persists its record on the info seam.

## What is broken or missing

- Nothing at purchase time; the caps and duplicate checks are in place (`MAX_SENSORS` 40, one active subscription per id, scouting/trial limits).

## Evidence

- Source-verified: `info-economy.ts` handlers at lines ~275–430, 469–590, 628–790, 865–1060.
