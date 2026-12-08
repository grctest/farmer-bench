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

## Enhancement pass

Re-verified every material claim against current source (runtime **not
re-probed**; no dispatcher probe authorized):

- F-41-1 confirmed: `field-work-resistance.ts:31-34`, `:256-268`;
  `agronomy.ts:617-726` still returns the cross-mode peak and the gate blocks on it.
- F-41-2 corrected (core confirmed; scope expanded): `agronomy.ts:1425-1436`
  (`controlled: false`), `soil.ts:1249-1266` (flat 0.18 control vs day-scaled growth),
  `application-constraints.ts:911-966`. `weedControl` is `weededRecently`
  (`agronomy.ts:445-469`), so herbicide passes do not affect the seedbank at all.
- F-41-3 confirmed as defensive: `crop-quality.ts:1715-1736` assumes append order,
  and current writers do append chronologically (`field-history.ts:23-35`,
  `field-zones.ts:413-426`, sorted merge at `:432-455`).
- F-41-4 confirmed: structured tags at `agronomy.ts:734-763`, live charge at
  `:770-812`; the exact-match memo helper (`application-constraints.ts:1598-1610`)
  has no caller.

Could not be re-verified without a run: whether the seedbank gap changes a
season's economics, and cross-year persistence beyond reading the code.

Queries used: `fieldMoaResistance|sprayResistanceDecision|sprayThresholdBlock`;
`advanceWeedSeedbank|decayHerbicideCarryover|projectWeedSeedbank`;
`rotationWeedPressure`; `weedCompletionCharges|ledgerRecordsWeedOrder|withWeedOrderTags|weedChargeMemo`;
`weededRecently`; `enforcePayback|advisoryOnly`. Direct reads of
`src/farmbench/engine/agronomy.ts`, `engine/soil.ts`, `engine/crop-quality.ts`,
`engine/field-work-resistance.ts`, `engine/application-constraints.ts`,
`engine/field-history.ts`, `engine/field-zones.ts`, `engine/agronomy-charges.ts`,
`prompts/scenario-prompts/41-weed-program-farmer.md`.

Evidence-class summary: source-verified for all four dispositions; no new
committed-artifact, runtime-probed or historical claims.
