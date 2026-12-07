# Verification - routine-procedures farmer

## What was verified

- The five dispatched procedure actions exist in the handler table and route to `applyRoutineProcedure` (source-verified).
- Species gating, state-derived operator skill, ignored caller `skill`, cash check, integer per-head cost, seeded complication on `husbandry.routine`, bounded 20-record history and unique sequence (source-verified).
- Complication writes a shared treatment/withdrawal record and an extra balanced ledger entry (source-verified).
- Procedure history is consumed by welfare and sale pricing; `procedureAdjustedSaleCents` has live callers (source-verified).
- `followUpDueDay` has no reader (grep over `src`, 2 hits both in the writer file).
- `pen_cleaning` is in the engine table but absent from the handler table.

## What was not verified

- No runtime run, no dispatcher probe, no model provider. Weights, seeded outcomes and profitability are "not re-probed".
- The 365-day economic result for the persona is unknown.
- Exact provider-visible schema for every alias was checked at the fallback-key layer, not by executing `exportToolSchemas`.

## Queries and reads

- `grep followUpDueDay` over `src` -> 2 hits, both `engine/routine-husbandry.ts`.
- `grep procedureSaleMultiplier|procedureAdjustedSaleCents|husbandryProcedureScore` over `src/farmbench` -> live callers in `observe.ts`, `livestock-welfare.ts`, `livestock-sale-gate.ts`, `registry-livestock.ts`.
- `grep dehorn|castrate|tag_id|hoof_trim|dental` in `registry-livestock-husbandry.ts` -> handler table lines 1578-1582.
- Read `engine/routine-husbandry.ts` in full; `tools/livestock/registry-livestock-husbandry.ts` around 60-120, 1340-1442, 1555-1583; `tools/input-schema-fallbacks.ts` 520-1000.

## Evidence summary

- Source-verified: RP-02, RP-03, RP-04 and all stage-matrix pass rows.
- Committed-artifact / historical: none relied on.
- Runtime-probed: none.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", 365-day horizon, `standard` herd detail assumed. Runtime marked **not re-probed**.
