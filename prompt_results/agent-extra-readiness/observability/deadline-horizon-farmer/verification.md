# Verification — deadline-horizon farmer

## Fixed setup

- Seed: 42 (the probe would use `--seed 1`); ruleset: current single ruleset; opening scenario: "standard diversified farm"; horizon: 365 days.
- Runtime: **not re-probed.** No dispatcher probe was authorized; `bun test`, the check chain, a model provider and the `lat` CLI were not run.

## What was verified

- `Observation.deadlines` is published from `publishedDeadlines` (observe.ts:3520).
- Named deadlines use `NAMED_DEADLINE_HORIZON_DAYS = 60` and are filtered `>= -7 && <= 60` (observe-alerts.ts:209; observe-views.ts:3459-3463).
- The near-term payables filter is `NEAR_TERM_DEADLINE_DAYS = 3` (observe-views.ts:29, 3472).
- Lease notice/renewal and RMA cutoffs are pushed into `namedDeadlines` (observe-alerts.ts:603-633, 681-699).
- `upcomingObligationItems` default horizon is 30 and is wrap-aware for `state.obligations` (obligations-night.ts:62-66, 122-137).
- `obligationDeadline` does not wrap (observe-alerts.ts:249-264).
- Prompt truncation slices deadlines to 8 (prompt.ts:459).

## What was not verified

- Whether F05-1/F05-2 actually occur in a seeded 365-day run (needs a dispatcher probe; not authorized).
- Whether an obligation with `dueDay < day` is ever present in `state.obligations` at observation time (depends on lifecycle removal; source shows obligations persist as state and can be created mid-year).
- Actual prompt contents for a given seed.

## Queries used (rg / grep, scoped)

- `upcomingObligationItems|namedDeadlines|NAMED_DEADLINE_HORIZON_DAYS|deadlines:` over `src/farmbench/**/*.ts`
- `NEAR_TERM_DEADLINE_DAYS|MAX_OBSERVED_ALERTS|alertPriority` over `src/farmbench/**/*.ts`
- `state.obligations|obligations.push` over `src/farmbench/**/*.ts`
- Direct reads: `observe-alerts.ts` (195-1014, 3460-3546), `observe-views.ts` (3300-3678), `observe.ts` (3300-3529), `obligations-night.ts` (1-285), `prompt.ts` (260-489).

## Evidence summary

| Claim | Class | Citation |
|---|---|---|
| Both horizons merged | source-verified | observe-views.ts:3459-3473 |
| 60-day named window | source-verified | observe-alerts.ts:209 |
| Lease/RMA in named set | source-verified | observe-alerts.ts:603-699 |
| Obligation no-wrap | source-verified | observe-alerts.ts:249-264 |
| dec10 fallback unconditional | source-verified | observe-views.ts:3474-3491 |
| 8-deadline prompt cap | source-verified | prompt.ts:459 |
| Live seeded run behavior | not re-probed | — |
