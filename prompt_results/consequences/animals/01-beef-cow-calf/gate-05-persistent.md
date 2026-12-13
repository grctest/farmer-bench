# Gate 5 - Persistent

**Verdict: Pass with caveats.** Herd consequences survive tick, phase and year boundaries; the one documented "year reset" (`resetColostrumForYear`) is narrower than its name suggests but cannot heal an adult cow.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | Any consequence-producing action, then `end_phase`/`end_day` across day 365 |
| Registration/availability predicate | Clock rollover `advancePhase` (`src/farmbench/engine/clock.ts#advancePhase:107-137`) |
| Handler | No rollover handler touches livestock; state is carried forward
| Engine mutation | Only per-tick decrements (`disease.daysRemaining`, `severity - 0.01`), never a bulk reset (`livestock-disease.ts:210-271`) |
| Scheduler/Night caller | Tick each phase; year boundary occurs in the morning phase after day 365 |
| Persisted state | `healthPct`, `conditionScore`, `conditionScoreHistory`, `disease`, `quarantineUntilDay`, `treatments` (absolute ticks), `vaccinations` (expiry year/day), `colostrum`, `breeding`, `movements` (death/purchase ordinals), `procedures`, `predation`, `weanedHead` |
| Observation/alert | `withdrawal` clocks, `standstill`, welfare issues, reserve alerts after rollover |
| Recovery action | Treatment, vet clearance, disposal |
| Buyer/disposal gate | Sale gate reads absolute tick/day clocks, so rollover cannot clear them |
| Ledger/NAV settlement | Treatment and disposal keys persist in the ledger; NAV recomputes from carried state |
| Exact source symbol | `advancePhase` (`clock.ts:107`), `resetColostrumForYear` (`livestock-nutrition.ts:393-407`), `advanceHerdDisease` (`livestock-disease.ts:210-271`) |
| Evidence class | source-verified |

## Year-boundary assertions

- No code iterates livestock at year rollover to reset health, condition, weight, disease, quarantine, withdrawal, calving/genetics history, cull history, parasite load or care ages; `advancePhase` only changes the clock (`clock.ts:107-137`).
- Disease persists because `daysRemaining` decrements by one per Night and the record survives until it reaches zero (`livestock-disease.ts:212,256-271`). A herd infected on day 360 is still quarantined on day 366.
- Withdrawal uses absolute ticks (`withdrawalTicksRemaining = startedTick + withdrawalTicks - currentTick`, `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`), so a year boundary does not shorten it.
- Quarantine uses absolute ordinals (`quarantineUntilDay`, gate at `livestock-sale-gate.ts:546-558`).
- `resetColostrumForYear` clears only `newborns`, `calvesFed` and `calvesMissed` when the birth year is older than the clock, and it is called only from `recordHerdBirth` (`livestock-nutrition.ts:415`), i.e. at the next birth, not at rollover. It never touches health or disease, so it cannot heal an adult cow; the newborn mortality window already closes after `COLOSTRUM_WINDOW_DAYS = 2` via `colostrumStatus.windowOpen`.
- Death-movement ordinals (`yearIndex * 365 + day`) keep the disposal clock across years (`src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock`).
