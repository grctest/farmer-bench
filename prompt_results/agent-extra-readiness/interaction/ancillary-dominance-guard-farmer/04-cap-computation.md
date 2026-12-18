# Stage 4 — Cap computation

**Question.** Is `phaseAncillaryCapCents` applied to every call, and does it
reflect documented phase rules? Is a capped call distinguished from a rejection?

## Source evidence (source-verified)

- Phase table: `src/farmbench/engine/ancillary-income.ts#PHASE_CAP_CENTS`
  (~17–22): morning 6,000¢, afternoon 9,000¢, evening 4,500¢, night 3,000¢.
  `phaseAncillaryCapCents` (~41–47) returns one of these and throws on unknown.
- Season ceiling: `ancillary-income.ts#SEASON_ANCILLARY_CAP_CENTS` (29) = 4,000,000¢;
  `seasonAncillaryRemainingCents` (~32–37) floors at zero.
- Applied on every call in `record_ancillary_income`:
  `capped = cappedAncillaryIncomeCents(grossCents, phase)` (~3019) then
  `recordedCents = min(capped.incomeCents, remainingCap, remainingSeasonCap)`
  (3020–3024). `remainingCap = max(0, capCents - alreadyRecorded)` (3013–3014),
  where `alreadyRecorded` is the same-phase/same-day accumulated amount
  (3006–3012) persisted in `extendedSystems.ancillary.recordedThisPhaseCents`
  (3199).
- Night remap: `phase = state.clock.phase === 'night' ? 'evening' : ...`
  (2995–2997). Custom-job path does the same (`custom-job-market.ts` 388).
- Invariant: `src/farmbench/engine/state/invariants-extra.ts` ~2790–2831 checks
  `ancillary.incomeCents >= 0`, `<= SEASON_ANCILLARY_CAP_CENTS`, valid
  `capPhase`, and `recordedThisPhaseCents <= phaseAncillaryCapCents(phase)`.
- Cap vs rejection: both handlers return `code: 'OK'` on every capped branch
  (finance.ts 3056–3077 and 3213–3233; custom-job-market.ts 458–492 and
  508–543).

## What works

- The phase table is applied to every live ancillary call and cumulatively
  within a phase/day; the season remainder is applied on top.
- An explicit invariant now bounds the persisted counters (closes prior F4).
- `capCents`, `remainingPhaseCapCents`, `remainingSeasonCapCents`,
  `cappedCents` are all returned in tool `data`, so a capped call is
  distinguishable from a normal settlement after the call.

## What is broken / missing for an AI agent

- **Two independent season counters.** The legacy path accumulates
  `extendedSystems.ancillary.incomeCents` = gross capped `recordedCents`
  (finance.ts 3195); the custom-job path accumulates
  `extendedSystems.customJobMarket.settled[].revenueCents` = **net** cents after
  liability (`custom-job-market.ts` 467, 503). Neither consults the other, so
  the documented single "all ancillary income combined" ceiling is not global,
  and the custom-job path undercounts its own headroom (net instead of capped
  gross).
- **Night cap row unreachable.** `PHASE_CAP_CENTS.night` can never be selected:
  both handlers are `phase: 'M/A/E'` and remap night to evening.
- **No pre-action phase headroom** in observation (stage 1).

## How to fix

Consolidate both paths on one persisted season counter that stores the capped
gross amount; have `acceptCustomJob` read and increment it. Delete or explicitly
document `PHASE_CAP_CENTS.night`. Project phase headroom into `Observation`.

**Runtime note.** Not re-probed; static symbol/caller chain only.
