# Stage 2: Wage settlement

Trace `record_ancillary_income` through `offFarmWageCents` and verify accepted
hours/rate settle once.

**Verdict: Functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | `record_ancillary_income` with `offFarmHours`, `wageCentsPerHour` (`finance.ts:2392-2400`) |
| Registration/availability | Phase `M/A/E`; no prerequisite |
| Handler | `wageOnly` branch (`finance.ts:2399-2400`), `offFarmWageCents` (`ancillary-income.ts:97-104`), `ancillaryIncomeCents` (`:54-68`) |
| Engine mutation | Posts ledger entries; updates `extendedSystems.ancillary` (`finance.ts:2744-2785`) |
| Scheduler/Night caller | Not applicable; tool-only |
| Persisted state/invariants | `ancillary.incomeCents`, `capYearIndex`, `capDay`, `capPhase`, `recordedThisPhaseCents` |
| Observation/alert | Response `data` reports gross/recorded/capped/remaining cap |
| Ledger/NAV | Cash debit and `custom_work` credit (plus cost accounts) (`finance.ts:2671-2743`) |
| Source symbol | `src/farmbench/engine/ancillary-income.ts#offFarmWageCents`, `src/farmbench/tools/registry/finance.ts#record_ancillary_income` |
| Evidence class | source-verified |

## What works

- Wage-only work needs no offer and prices `round(hours * rate)`.
- The phase cap and cumulative `recordedThisPhaseCents` prevent repeated calls
  from paying beyond the published cap, so "settles once" holds economically
  even without an explicit once-key.
- The ledger posts the real movement; the response is `OK` with `recordedCents`.

## What is broken or missing

- The wage rate is caller-supplied and unvalidated (F04-3).
- Owner hours consumed are not added to `workedHoursToday` (F04-2).

## Fix

See F04-2/F04-3.
