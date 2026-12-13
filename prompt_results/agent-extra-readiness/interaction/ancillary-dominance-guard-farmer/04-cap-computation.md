# Stage 4 - Cap computation: is `phaseAncillaryCapCents` applied consistently?

## Design intent

`lat.md/enterprise-economics.md:13`: the cap is enforced cumulatively within a phase, and `phaseAncillaryCapCents` is the published per-phase limit.

## What the code does

- `PHASE_CAP_CENTS` = morning 6,000 / afternoon 9,000 / evening 4,500 / night 3,000 cents (`src/farmbench/engine/ancillary-income.ts:21-26`), read through
  `phaseAncillaryCapCents` (`:45-51`), which throws on an unknown phase.
- Season ceiling `SEASON_ANCILLARY_CAP_CENTS` = 4,000,000 cents (`:33`) with `seasonAncillaryRemainingCents` (`:36-41`).
- `record_ancillary_income` maps night to evening (`finance.ts:2870-2872`), reads the cumulative phase usage from
  `extendedSystems.ancillary.recordedThisPhaseCents` when the phase/day/year match (`:2878-2887`), and truncates to
  `min(capped, remainingCap, remainingSeasonCap)` (`:2894-2899`). It writes the usage back (`:3070-3077`).
- `acceptCustomJob` maps night to evening and applies `cappedAncillaryIncomeCents` and `seasonAncillaryRemainingCents`
  (`custom-job-market.ts:390-412`), but keeps no cumulative phase record and sums its own `settled` rows for the season (`:390-401`).

## What works

The cap table is a single published authority and the record path applies it cumulatively and exactly as documented. Gross income is computed with an effectively unbounded cap first (`finance.ts:2864-2869`) so truncation happens once, in the cap step.

## What is broken or missing

- **Phase cap is not cumulative on the accept path** (F3, high): each `accept_custom_job` call gets the full phase cap.
- **Season ledger is split** (F4, high): the record path uses `extendedSystems.ancillary.incomeCents`, the accept path its own `settled` rows, so the season ceiling is enforced twice independently.
- Night is folded into evening for the cap, which is documented nowhere in `lat.md/`.

## How to fix

Extract one helper - `settleAncillary(state, {phase, grossCents}) -> {state, recordedCents, remaining...}` - that owns the phase counter and season total, and call it from both paths. Document the night->evening mapping.

## Runtime status

Not re-probed.
