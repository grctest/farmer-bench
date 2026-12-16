# Stage 7 - Settlement ticket

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/finance.ts` (3139-3221), `src/farmbench/engine/ledger.ts#postLedgerEntry`.

## What works

The ticket reports the engine-derived offer terms (`grossCents`, `recordedCents`, `cappedCents`, `costCents`, `netCents`, `liabilityCents`, `phaseCapCents`, `remainingPhaseCapCents`, `seasonIncomeCents`, `remainingSeasonCapCents`, `standingHit`, `ignoredArgs`) and the posting goes through `postLedgerEntry`, which refuses an unbalanced entry. A caller `rateCents`/`units` is echoed as ignored, and the same `offerId` cannot be settled twice on different days (`ALREADY_SETTLED` from the persisted completion marker).

## What is broken

The ticket's `netCents` inherits the caller-declared costs from stage 3, so a zero-cost claim shows an inflated net; the figures the engine can prove (offer rate/units, caps) are correct.

## Fix

Stage 3 fix.
