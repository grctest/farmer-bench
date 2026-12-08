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

## Enhancement pass

Re-verified every finding against current source; runtime not re-probed
(fixed setup would be seed 42, current ruleset, "standard diversified farm",
365 days; no dispatcher probe authorized).

- F05-1: `obligationDeadline` `observe-alerts.ts:249-264`; near-term filter and sort
  `observe-views.ts:3466-3472, 3492-3494`; `daysUntilYearDay` no wrap `observe-alerts.ts:470-477`.
  Corrected: `labour-compliance.ts:428` writes `extendedSystems.compliance.obligations`, not
  `FarmCore.obligations`; no writer of `FarmCore.obligations` exists and the standard scenario
  seeds `[]` (`scenario.ts:787`), so this is latent. Re-graded Medium -> Low. The same one-sided
  filter also affects `scheduledDeadline` (`observe-alerts.ts:448-466`).
- F05-2: fallback `observe-views.ts:3474-3491`; scope corrected - the row is outside the 60-day
  window year-round (e.g. +244 days on day 100, -24 on day 350), not only negative after Dec 10.
- F05-3: `prompt.ts:459`; `visibleToolNames` deadline loop `:345-347`. Confirmed.
- F05-4: `NEAR_TERM_DEADLINE_DAYS = 3` `observe-views.ts:29`; cashFlow 14 `:3593`;
  `upcomingObligationItems` default 30 `obligations-night.ts:64`. Confirmed.
- NEW-01: `namedDeadlines` pushes at `observe-alerts.ts:619-625, 634-656, 657-669` without
  `enablingTool` (optional per `observe.ts:1483-1484`).

Could not verify: whether F05-1/F05-2 rows actually occur in a seeded 365-day run, the actual
prompt contents for a seed, and live ordering - all need a dispatcher probe. `FarmCore.obligations`
reachability could not be settled beyond "no writer in source".

Queries used: `daysUntilYearDay|obligationDeadline|scheduledDeadline`; `obligations` and
`'obligations'` over `src`; `obligations: .*filter|obligations: \[|\.obligations\.push`;
`scheduled: .*filter|scheduled\.filter`; `publishedDeadlines|MAX_OBSERVED_DEADLINES`;
`state\.obligations`; `interface DeadlineObservation`; `UPCOMING|NEAR_TERM_DEADLINE_DAYS`;
plus reads of observe-alerts.ts, observe-views.ts, observe.ts, prompt.ts, obligations-night.ts,
labour-compliance.ts, scenario.ts, finance-state.ts, types.ts.

Evidence summary: source-verified 5 (F05-1, F05-2, F05-3, F05-4, NEW-01); runtime-probed 0;
committed-artifact 0; historical 0. Dispositions: confirmed 2, corrected 2, invalidated 0, new 1.
