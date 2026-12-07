# Verification - Weed-program farmer

## What was verified

- Seedbank and carryover helpers and their Night callers (`src/farmbench/engine/soil.ts:1249-1340`, `src/farmbench/engine/agronomy.ts:1425-1441`).
- Seedbank projection has a live read caller (`src/farmbench/tools/registry/observability.ts:446`), so L-41-3 is resolved.
- Weed charge dedupe uses structured tags, not memo substrings (`src/farmbench/engine/agronomy.ts:734-812`), so M-41-1 is not reproducible.
- Mechanical tool selection is resolved from the owned fleet (`src/farmbench/engine/application-constraints.ts:988-997`), and stage/crop refusals are coded (`:911-966`).
- Tillage policy is enforced at booking with a coded envelope (`src/farmbench/tools/registry-work-orders.ts:531-540`).
- Resistance rebuild from completed orders (`src/farmbench/engine/agronomy.ts:617-726`) and the mode-blind gate (`src/farmbench/tools/registry/field-work-resistance.ts:31-34`).

## What was not verified

- No 365-day run, dispatcher probe, `bun test`, check chain, model provider or
  lat CLI. Runtime: **not re-probed**.
- Whether the seedbank gap materially changes a season's economics.
- Any cross-year persistence claim beyond reading the code.

## Representative queries

- `grep -n "advanceWeedSeedbank|decayHerbicideCarryover|projectWeedSeedbank" src/farmbench/**/*.ts`
- `grep -n "weedCompletionCharges|withWeedOrderTags|ledgerRecordsWeedOrder" src/farmbench/**/*.ts`
- `grep -n "assertTillageSystem|tillageSystemForbids|tillageConflictReason" src/farmbench/**/*.ts`
- `grep -n "export function (advanceWeedSeedbank|...)" src/farmbench`

## Evidence summary

All material claims are source-verified file:line. The two notes in the prompt
were checked against current code: L-41-3 is resolved and M-41-1 is no longer
reproducible. Two material gaps remain: the mode-blind resistance gate and the
seedbank control path.

## Fixed evidence setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. Runtime: not re-probed.
