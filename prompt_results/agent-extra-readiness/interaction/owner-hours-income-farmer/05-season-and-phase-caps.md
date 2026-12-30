# Season and phase caps

## Scope

Verify caps truncate income through the documented ledger path and remain visible to the caller.

## Published caps (source-verified)

- `phaseAncillaryCapCents`: morning 6000, afternoon 9000, evening 4500, night 3000 (`PHASE_CAP_CENTS` in `src/farmbench/engine/ancillary-income.ts`).
- `SEASON_ANCILLARY_CAP_CENTS = 4_000_000`; `seasonAncillaryRemainingCents(seasonIncome)` = `max(0, 4_000_000 − seasonIncome)` with non-negative check.
- `cappedAncillaryIncomeCents(gross, phase)` returns `{ incomeCents, capped }`, clamping at the phase cap.
- `ancillaryDominanceGuard(gross, phase, seasonIncome)` fires when `gross >= phase cap` or `seasonIncome >= season cap`.

## Handler path (source-verified)

- Phase is read from the clock, with `night` mapped to `evening` (`record_ancillary_income` is phase-gated to `M/A/E`, so night never reaches it).
- Cumulative tracking lives on `extendedSystems.ancillary`: `{ incomeCents, capYearIndex, capDay, capPhase, recordedThisPhaseCents }`. `alreadyRecorded` is read only when year, phase and day all match.
- `remainingCap = max(0, phaseCap − alreadyRecorded)`; `remainingSeasonCap = seasonAncillaryRemainingCents(seasonIncome)`.
- `recordedCents = min(capped.incomeCents, remainingCap, remainingSeasonCap)`.
- `dominanceBlocked = dominanceTripped && (remainingCap === 0 || remainingSeasonCap === 0)`. When tripped, unblocked and `alreadyRecorded === 0`, an `ANCILLARY_DOMINANCE` notice is appended (`NOTICE-ANCILLARY-DOMINANCE-<year>-<day>`).
- Ledger: `debit cash recordedCents` + `credit custom_work recordedCents`; a zero-recorded call posts nothing (unless costs/late liability exist) and still returns `OK` with the truncation visible in `data`.
- The same cumulative ledger seam is shared with `accept_custom_job` (`src/farmbench/engine/custom-job-market.ts`) so neither path can double the phase or season cap.

## Runtime probes (seed 1)

| Scenario | Result |
|---|---|
| Pure: `phaseAncillaryCapCents` for morning/afternoon/evening/night | 6000 / 9000 / 4500 / 3000 |
| Pure: `seasonAncillaryRemainingCents(3_999_000)` | 1000 |
| Day-1 morning: 4h × 2000 | gross 8000 → recorded 6000, `cappedCents: 2000` |
| Second morning call | gross 4000 → recorded 0, `remainingPhaseCapCents: 0` |
| Day-10 morning seeded with season income 3,998,000: 4h × 2000 | gross 8000 → `recordedCents: 2000`, `seasonIncomeCents: 4_000_000`, `remainingSeasonCapCents: 0`, cash +2000 |
| Next call after season ceiling | `OK`, `recordedCents: 0`, `dominanceBlocked: true`, cash unchanged |

## Invariant

`recordedCents ≤ phase cap − alreadyRecorded` and `recordedCents ≤ season cap − seasonIncome`; `extendedSystems.ancillary.incomeCents` is monotone within a crop year and resets when `capYearIndex` changes; the posted ledger entry balances; truncation is always reported in the response `data` (`grossCents`, `recordedCents`, `cappedCents`, `remainingPhaseCapCents`, `remainingSeasonCapCents`, `dominanceBlocked`).

## Evidence class

- `source-verified`: cap constants and helper functions, cumulative handler logic, shared seam with `accept_custom_job`.
- `runtime-probed`: phase-cap truncation, cumulative zero-record, season-cap truncation and exhaustion.

