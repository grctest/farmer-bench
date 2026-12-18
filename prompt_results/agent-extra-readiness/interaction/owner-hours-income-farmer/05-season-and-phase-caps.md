# Stage 5 - Season and phase caps

**Verdict:** WORKS (advisory notes)
**Evidence:** source-verified; runtime-probed: none (dispatcher probe skipped).
**Intent (committed-artifact):** `lat.md/enterprise-economics.md#Ancillary income`
("It enforces the published cap cumulatively within a phase: a capped or
loss-making job still posts the real cash movement and returns `OK`, with the
capped amount reported in `data`").

## Claim

Caps truncate income through the documented ledger path and remain visible to
the caller.

## Source trace (exact fields)

| Field | Current source |
|---|---|
| Schema | No cap-related input; caps are engine constants. |
| Registry / availability predicate | Tool phase `M/A/E` (`finance.ts:2761`); night invocation is gated by the dispatcher (`PHASE_NOT_ALLOWED`). |
| Handler | `phase = state.clock.phase === 'night' ? 'evening' : state.clock.phase` (`:2995-2997`); `capCents = phaseAncillaryCapCents(phase)` (`:3013`); `remainingCap`, `remainingSeasonCap` (`:3014-3016`); `capped = cappedAncillaryIncomeCents(grossCents, phase)` (`:3019`); `recordedCents = min(capped.incomeCents, remainingCap, remainingSeasonCap)` (`:3020-3024`); zero-headroom branch (`:3056-3077`). |
| State mutation | `extendedSystems.ancillary` stores `incomeCents`, `capYearIndex`, `capDay`, `capPhase`, `recordedThisPhaseCents` (`:3192-3201`); resets when `capYearIndex` differs (`:2998-3000`). |
| Ledger posting | `postLedgerEntry` at `:3151-3157`; amount is `recordedCents` (the capped amount), not gross. |
| Observation | `data` reports `grossCents`, `recordedCents`, `cappedCents`, `phaseCapCents`, `remainingPhaseCapCents`, `seasonIncomeCents`, `seasonCapCents`, `remainingSeasonCapCents`, `dominanceTripped`, `dominanceBlocked` (`:3213-3233`). |
| Invariant | `cappedAncillaryIncomeCents` floors at the phase cap; `seasonAncillaryRemainingCents` floors at zero; dominance notice emitted once when a phase first reaches the ceiling (`:3165-3182`). |
| Evidence class | source-verified. |

## What works

- Phase caps `6000 / 9000 / 4500 / 3000` cents (`ancillary-income.ts:17-22`,
  exposed via `phaseAncillaryCapCents`, `:41-47`) and season cap
  `SEASON_ANCILLARY_CAP_CENTS = 4_000_000` (`:29`, remaining via
  `seasonAncillaryRemainingCents`, `:32-37`).
- `recordedCents` is the minimum of capped gross, remaining phase capacity and
  remaining season capacity (`:3020-3024`), and that amount - not gross - is
  what reaches the ledger (`custom_work` credit, `cash` net movement).
- `ancillaryDominanceGuard` (`:183-193`) is live at `:3001-3005`; one
  `ANCILLARY_DOMINANCE` notice is emitted when a new phase first reaches the
  ceiling (`:3165-3182`).
- `code: 'OK'` on a capped call means a cap never becomes a rejection that would
  roll back the posting, matching the documented guarantee.

## What is broken or missing

- **F5 (low):** the `night` phase-cap row (`3000` cents, `ancillary-income.ts:21`)
  is unreachable from this tool - the tool phase is `M/A/E` (`finance.ts:2761`)
  and the handler maps `night` to `evening` (`:2995-2997`). It is dead
  configuration relative to the callable surface.
- **F6 (low):** when `recordedCents === 0 && costCents === 0 && liabilityCents
  === 0`, the handler returns `OK` with **no ledger posting at all**
  (`:3056-3077`). The "capped job still posts real cash" guarantee is true only
  while headroom remains; at zero headroom the call is a silent informational
  no-op. `dominanceBlocked`/headroom are still visible in `data`, so this is
  advisory rather than a cap violation.
- The season counter is trusted from `extendedSystems.ancillary` and reset by
  year (`:2998-3000`); no invariant in this path bounds a corrupt
  `incomeCents` by `SEASON_ANCILLARY_CAP_CENTS` (the remaining function simply
  floors at zero). Advisory only.

## Fix

- Drop or explicitly document the `night` row and the `night -> evening` mapping
  (F5); return a distinct informational code such as `CAP_REACHED` for the
  zero-headroom branch so a no-op is distinguishable from a settlement (F6);
  optionally assert `ancillary.incomeCents <= SEASON_ANCILLARY_CAP_CENTS` at the
  observation/invariant boundary.

## Regression scenarios

- Positive: an evening call whose gross exceeds `4500` posts exactly `4500`
  (less costs/liability) and reports `cappedCents = gross - recordedCents` and
  reduced `remainingSeasonCapCents`.
- Negative: a night invocation is `PHASE_NOT_ALLOWED` (runtime not re-probed;
  static phase-gate expectation); a call at zero phase/season headroom takes the
  no-op branch with `dominanceBlocked: true` and `recordedCents: 0` and posts
  nothing.
