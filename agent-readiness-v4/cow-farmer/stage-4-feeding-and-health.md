# Stage 4 — Feeding and health (v4)

## Intended behavior

`lat.md/livestock-systems.md#Nutrition and growth` / `#Disease and health`, `lat.md/nutrient-herd-detail.md` and `prompts/02-cow-farmer.md` §3.4 require `mix_tmr`, feed/water, ration phases, reserve coverage, health programmes, diagnostics, herd work, routine procedures, vaccination and withdrawal.

## Current state

**Works.** `FEED_PHASES` is imported and used by the feed handler (F15 fixed); `manage_herd_work action=trim` completes a hoof-trim session (F14 fixed); `src/farmbench/engine/labor-system.ts#runNightDomainPasses:538` runs owner-only health domains; ration evaluation lives in `src/farmbench/engine/livestock-ration.ts`. Withdrawal is enforced at sale/processing (`src/farmbench/tools/registry/markets.ts`, `src/farmbench/tools/registry/animal-care.ts`, CF-4 analogue). Residue fines now post to the ledger (`registry-livestock-sales.ts`, F20 fixed half).

**Broken/missing.** F12 (still-open): `dailyMortality` (`src/farmbench/engine/livestock-reserves.ts`) is reachable only via superseded `mortalityCheck` (`src/farmbench/engine/livestock.ts#mortalityCheck:149`, flagged at `src/farmbench/engine/livestock-tick.ts:3`); `rollupCohortHungerThirst` has no callers. F13 (still-open): `vaccineEfficacy` (`src/farmbench/engine/herd-work.ts:363`) is read only by displays; `vaccinateHerd`/`advanceHerdDisease` ignore it. N2 (still-open, not re-probed): a fed dairy season lost head in v3; cause not isolated. N5 now FIXED with residual: `kind` is in `COMMON_TOOL_ARG_KEYS:223`; only `task` and the `lot_id` alias remain.

## Fix

Feed sufficiency into live tick mortality and call the rollup; multiply vaccine coverage by efficacy; instrument death notices by cause to isolate attrition; advertise health-tool keys.

## Verdict

Feeding/health actions mutate real state; three mechanics are inert or unobserved.
