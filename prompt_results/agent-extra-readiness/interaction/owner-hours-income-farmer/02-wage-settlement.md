# Wage settlement

## Scope

Trace `record_ancillary_income` through `offFarmWageCents` and verify accepted hours/rate settle once.

## Trace (source-verified)

1. **Input parse** — `offFarmHours = max(0, numberArg(input,'offFarmHours',0))`, `wageCentsPerHour = max(0, numberArg(input,'wageCentsPerHour',0))`, `offerId` from `input.offerId`.
2. **Wage-only predicate** — `wageOnly = offerId === null && offFarmHours > 0 && wageCentsPerHour > 0`. Wage-only calls skip the posted-offer table, the licence gate and the completed-work evidence gate (`completedHarvestWorkEvidence`), using `{ ok: true, hours: offFarmHours }` instead.
3. **Pricing** — `wageCents = offFarmWageCents(offFarmHours, wageCentsPerHour)` = `Math.round(offFarmHours * wageCentsPerHour)` (`src/farmbench/engine/ancillary-income.ts#offFarmWageCents`). Gross = `ancillaryIncomeCents(0, 0, wageCents, Number.MAX_SAFE_INTEGER)` = `Math.round(0 * 0) + Math.round(wageCents)`.
4. **Cumulative cap** — reads `extendedSystems.ancillary` (same year/phase/day) to get `alreadyRecorded`, `remainingCap`, `remainingSeasonCap`; `recordedCents = min(capped.incomeCents, remainingCap, remainingSeasonCap)`.
5. **Ledger posting** — `postLedgerEntry(..., 'Record ancillary custom work', entries, onceKey)`; for a pure wage call the entry is `debit cash recordedCents` + `credit custom_work recordedCents` (balanced). Costs (`fuel`, `labor`, `repairs`, `contractor_expense`) only appear when the caller supplies cost args.
6. **State mutation** — `finance.cashCents` set from ledger cash balance; `extendedSystems.ancillary = { incomeCents: seasonAfter, capYearIndex, capDay, capPhase, recordedThisPhaseCents: alreadyRecorded + recordedCents }`.
7. **Observation** — returns `code: 'OK'` plus `grossCents, recordedCents, costCents, netCents, cappedCents, dominanceTripped, dominanceBlocked, phaseCapCents, remainingPhaseCapCents, seasonIncomeCents, seasonCapCents, remainingSeasonCapCents, liabilityCents`.

## Settle-once semantics

Wage-only calls carry no persisted once-key. Repeated calls are not idempotent per request; they are bounded cumulatively by `recordedThisPhaseCents` against the phase cap and by `incomeCents` against the 4,000,000 season ceiling. A capped or loss-making call still posts and returns `OK` with the truncated amount reported in `data`.

## Runtime probe (seed 1, day 1 morning)

| Call | Result |
|---|---|
| `record_ancillary_income { offFarmHours: 4, wageCentsPerHour: 2000 }` | `OK`; gross 8000, recorded 6000 (morning cap), `cappedCents: 2000`, cash delta +6000 |
| Same call again in the same phase | `OK`; gross 4000, recorded 0, `remainingPhaseCapCents: 0`, no cash movement |
| `offFarmWageCents(4, 2000)` pure | 8000 |
| `cappedAncillaryIncomeCents(8000, 'morning')` | `{ incomeCents: 6000, capped: true }` |

## Invariant

Recorded wage income equals `min(offFarmWageCents, phase remaining, season remaining)`; the ledger entry is balanced; no wage income posts when the hour-conflict check rejects.

## Evidence class

- `source-verified`: handler wiring, `offFarmWageCents`, `ancillaryIncomeCents`, phase/season ledger path.
- `runtime-probed`: seed-1 wage settlement and cumulative-cap observations.

