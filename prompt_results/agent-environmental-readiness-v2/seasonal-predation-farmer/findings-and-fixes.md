# Findings and fixes — seasonal-predation farmer

Severity-ranked with exact file/symbol fixes.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 3 |

## Medium

### M1 — Two divergent risk projections

- **Where:** `src/farmbench/tools/registry/foundation.ts` (`predationRiskBand`, derived from `herd.predation.events.length`) vs `src/farmbench/engine/predation.ts#predationRiskView` / `#predationRisk` (modelled forward probability).
- **Problem:** The observation band is retrospective (past events) while the tool reports forward risk. Before any loss, observation says `low` during peak season; the two can invert after several lucky events. An agent planning on observation under-guards.
- **Fix:** Make `predationRiskBand` call `predationRisk(seed, herd, clock, state)` and band on `nightlyRiskPct` (e.g. `<1% low, <5% medium, else high`), and include `daysToPeak`. Keep the realized-event count as a separate `predationHistory` field, not the risk band. Add a unit test that a peak-season herd with no events is not `low`.

### M2 — Realised loss is not attributed in observation

- **Where:** `src/farmbench/engine/predation.ts#advancePredationNight` (event records `head`/`kind` only); herd observation in `src/farmbench/engine/observe.ts`.
- **Problem:** The agent can see events but not head or value lost, so the cost of inaction is invisible without diffing head manually.
- **Fix:** Accumulate `seasonHeadLost` and `seasonValueLostCents` on `HerdPredationState` (using herd NAV per head at event time) and surface them on the herd observation and in `manage_predation action: 'status'`. Also raise the event ledger entry's severity in `predationAlerts`.

## Low

### L1 — Predation Night pass owned by the labor system

- **Where:** `src/farmbench/engine/labor-system.ts` (`advancePredationNight(next, seed)`).
- **Problem:** Ownership is surprising and fragile; disabling/reordering labor silently stops predation.
- **Fix:** Invoke `advancePredationNight` from the livestock (or a dedicated predation) system in `CANONICAL_SYSTEM_ORDER`, or document the labor ownership explicitly in `lat.md/livestock-systems.md`.

### L2 — Two parallel predation models with inconsistent species coverage

- **Where:** `src/farmbench/engine/livestock-tick-helpers.ts#applyFoxRaid` (poultry-only, `fox_raid` event) vs `src/farmbench/engine/predation.ts#advancePredationNight` (any registered herd).
- **Problem:** Controls bought for one model do not reduce risk in the other; species coverage differs.
- **Fix:** Route the `fox_raid` event through `predationRisk` (e.g. multiply risk for the event) instead of a separate take-share path, or make `applyFoxRaid` honour installed predator controls and document the split.

### L3 — `daysToPeak` not wrapped to next year

- **Where:** `src/farmbench/engine/predation.ts#predationRiskView` (`daysToPeak: profile.peakDay - state.clock.day`).
- **Problem:** Negative after the peak, misleading in the off-season.
- **Fix:** `const raw = profile.peakDay - state.clock.day; const daysToPeak = ((raw % 365) + 365) % 365;`.
