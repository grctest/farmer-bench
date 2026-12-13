# Stage 8 - Evidence and settlement over a 365-day year

## Design intent

A fixed-seed 365-day year should show the guard holding while capped calls still settle real cash - or show plainly that the mechanic is cosmetic.

## What the code does

- 365 days x 4 phases = 1,460 ticks (`src/farmbench/engine/clock.ts:99-127`).
- Ancillary settlement is synchronous inside the tool call and posts to the ledger immediately
  (`src/farmbench/tools/registry/finance.ts:3008-3023`); there is no nightly ancillary pass -
  grep finds no ancillary content in `src/farmbench/engine/finance-system.ts` beyond the notice code (`:61`) and none in
  `lat.md/finance-night.md`.
- Season totals are read from two different seams (stage 4).
- NAV is computed from the resulting ledger/cash state (`src/farmbench/engine/scoring.ts`, not re-traced here).

## What works

Every accepted settlement changes real ledger state, so season-scale effects are real rather than telemetry: income posts, costs post, liability posts, and the phase/season record advances.

## What is broken or missing

- No committed 365-day artifact exercises cap farming; no scripted scenario in `src/farmbench/runner/scenario-library.ts` names ancillary income.
- The prompt's map of the docs ("`lat.md/finance-night.md` - how ancillary cash posts in nightly settlement") does not match the implementation: settlement is same-call. This documentation gap should be fixed in `lat.md/enterprise-economics.md#Ancillary income`.
- Whether the guard actually prevents dominance across a whole season is unproven at runtime (not re-probed), and the split ledgers make it possible for a season to exceed the published ceiling.

## How to fix

1. Consolidate the cap ledgers (stages 4).
2. Add a fixed-seed scripted scenario that (a) repeatedly settles wage-only income until the phase and season caps bind, (b) records cash, `custom_work` and `losses` balances per call, and (c) asserts the season total never exceeds `SEASON_ANCILLARY_CAP_CENTS` across both paths; store the output under `prompt_results/` (never as a new golden without `scripts/check-golden-updates.ts`).
3. Add unit tests: capped call returns OK and posts (partial headroom); exhausted cap returns OK with no posting; a second accept in one phase is truncated.

## Runtime status

Not re-probed. No 365-day run, dispatcher probe or model provider was executed.
