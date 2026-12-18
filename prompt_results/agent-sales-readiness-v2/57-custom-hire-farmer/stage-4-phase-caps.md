# Stage 4 - Phase caps

Are the per-phase caps in `cappedAncillaryIncomeCents` enforced at settlement?

## What the design docs say

- `src/farmbench/engine/ancillary-income.ts` (lines 11-29): a per-phase cap and a season ceiling exist so off-farm work "can buffer a bad crop year but never dominate the benchmark".
- `lat.md/enterprise-economics.md`: "It enforces the published cap cumulatively within a phase: a capped or loss-making job still posts the real cash movement and returns `OK`".
- `lat.md/invariants.md` and `lat.md/state-seams.md`: persisted seams are structurally validated.

## What the code does

The record path (`record_ancillary_income`) is cumulative and persisted:

- `PHASE_CAP_CENTS` morning 6,000 / afternoon 9,000 / evening 4,500 / night 3,000 (`ancillary-income.ts:17-22`), season 4,000,000 (`:29`).
- `alreadyRecorded` is read from `extendedSystems.ancillary.recordedThisPhaseCents` when the phase/day/year match (`finance.ts:2998-3012`), `remainingCap` and `remainingSeasonCap` are derived (`:3013-3016`), `recordedCents = min(capped, remainingCap, remainingSeasonCap)` (`:3020-3024`), and the seam is written back (`:3192-3201`).
- `src/farmbench/engine/state/invariants-extra.ts:2789-2835` validates `incomeCents <= SEASON_ANCILLARY_CAP_CENTS` and `recordedThisPhaseCents <= phaseAncillaryCapCents(capPhase)`.

The market path (`accept_custom_job`) is not:

- Its season total is computed from its own seam `extendedSystems.customJobMarket.settled` (`custom-job-market.ts:388-400`), never from `extendedSystems.ancillary`.
- Its phase cap is applied to each job independently (`:407-411`): there is no `recordedThisPhaseCents`, so two 9,000-cent jobs in one afternoon pay 18,000.
- It never writes `extendedSystems.ancillary`, so the record path and its invariant do not see this income.

Consequences:

- The same season can collect up to 4,000,000 cents through `record_ancillary_income` (including wages) **and** up to 4,000,000 cents through `accept_custom_job`.
- In one phase an agent can collect the phase cap from each path, and multiple times on the accept path.
- The observation `capCents` (`observe-views.ts:1846-1851`) reports only the record-path ledger, so the agent sees the wrong remaining cap after any accept-path income.
- `ancillaryDominanceGuard` (`ancillary-income.ts:183-193`) only returns a boolean; the handler uses it to set `dominanceBlocked` and to append a notice (`finance.ts:3001-3018`, `:3165-3182`) - it never rejects. The dominance notice is pinned as notice-only by `tests/unit/engine/waste-rumour-ancillary.test.ts:197-232`, while `lat.md/enterprise-economics.md` says the guard "stops ancillary income from dominating the score".
- The night phase cap (3,000) is unreachable: both tools are `M/A/E` and coerce `night` to `evening` (`finance.ts:2995-2997`; `custom-job-market.ts:388`).

## Verdict

Broken. The record path enforces the cap; the market path has a second, independent cap ledger, so the effective ceiling is double and the phase cap is not cumulative there.

## Findings

- F57-02 (critical): two independent ancillary cap ledgers.
- F57-18 (low): dominance guard is notice-only.

## Fixes

1. Delete the `customJobMarket` season accounting and have `acceptCustomJob` reserve phase/season room through the same `extendedSystems.ancillary` seam (shared helper `reserveAncillaryIncome(state, gross, phase)`), so one invariant covers both paths.
2. Make the phase cap cumulative on the accept path (`recordedThisPhaseCents` keyed by year/day/phase).
3. Either make `ancillaryDominanceGuard` a rejection or correct the doc to "advisory tripwire; the phase/season caps bound income".
4. Publish `phaseAncillaryCapCents` and remaining caps in the custom-hire observation and in both settlement results.
