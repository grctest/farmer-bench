# Stage 2 — Peak hiring

Audit record: seed `1` (not executed) · ruleset `realism_v1` · opening `standard` · active
domains `farm`, `machinery`, `storage` · horizon 365 d × 4 phases · evidence class
**source-verified** only · runtime: not re-probed.

Stage verdict: **fully functional** as a hiring mechanic. Candidate depth, peak pricing,
wage bands, ramp and rollback are real and state-derived. The mechanism is **not** shaped by
flower season: `seasonalCrewDemand` is dead (SL-11) and the peak-hire window covers only the
September cut.

## Evidence matrix

| Element | Symbol | Behaviour | Evidence |
|---|---|---|---|
| Tool | `src/farmbench/tools/registry/labor.ts#laborToolEntries` (`hire_worker`, order 47, phase `M/A/E`) | `available: externalLaborAllowed` (hidden when `allowExternalLabor: false`) | source-verified |
| Mutation | `src/farmbench/engine/labour-management.ts#hireWorker` | appends `WorkerState` to `state.labour.workers`; `wagesPayableCents` defaulted to 0 | source-verified |
| Clock phase | `src/farmbench/engine/task-assignments.ts#onboardingPhaseForDay` | day windows: planting 60–150, harvest 240–300, calving 1–40, else `field` | source-verified |
| Peak predicate | `src/farmbench/engine/labour-management.ts#isPeakHirePhase` | true only for `planting`/`harvest`/`calving` (`HIRE_SURGE_MULTIPLIERS` 1.35 / 1.40 / 1.25) | source-verified |
| Pool depth | `#hireMarketPoolSize` | seeded weekly draw: 12–16 off peak, 6–9 in a crunch (same seed, same week ⇒ same pool) | source-verified |
| Surge | `#hireSurgeMultiplier` | multiplier from `HIRE_SURGE_MULTIPLIERS`, else 1 | source-verified |
| Hire cost | `#hiringCostCents` | `round(5000 × surge × (1 + max(0, 0.85−reliability) × 0.5))` in peak; base 5000 off peak | source-verified |
| Demand helper | `#seasonalCrewDemand` | **zero production callers** (public re-export only) — SL-11 | source-verified |
| Ramp | `src/farmbench/engine/labour-ramp.ts#onboardingHoursFactorForWorker` | 1.25 while `onboardingRampDaysRemaining > 0` (14 d, +2 d in peak phases); consumed by `scheduler/capacity.ts:363` (reciprocal crew factor) and `task-assignments.ts:1088` (chore pricing) | source-verified |
| Peak-ramp phases | `#ONBOARDING_PEAK_PHASES` | `['planting','harvest','calving']` | source-verified |
| Bands | `src/farmbench/engine/labour-management.ts#ROLE_WAGE_BAND` | `operator|foreman → machinery`, etc. — missing `context.catalog.labour.wage_bands` fails closed `CATALOG_REQUIRED` | source-verified |

## Guard and rollback trace

- `HEADCOUNT_EXCEEDED` (`OWNER_SPAN_OF_CONTROL`) is checked before any mutation.
- `WORKER_ID_RESERVED` forbids `W-owner`; `DUPLICATE_WORKER` forbids a duplicate id.
- Seeded ceiling: a bare hire gets the week's best candidate's skill; a named index uses that
  candidate's skill/reliability/wage ask; a declared `skill` is clamped to the market ceiling and
  a declared `reliabilityScore` can only lower the candidate's; the discarded values are echoed
  in `ignoredArgs`. Credentials cannot be declared (`VALIDATION_ERROR`, redirects to
  `manage_workforce`).
- `WAGE_OUT_OF_BAND` / `INSUFFICIENT_FUNDS` return before `postLedgerEntry`; the ledger posting
  is a balanced `labor` debit / `cash` credit for `HIRING_COST_CENTS`, and
  `finance.cashCents` is decremented in the same return. Cash never moves on a rejected call.
- `workersCompCovered` is persisted on the worker seam (default `true`); it is read by the
  Night comp-claim hook (`workersCompFarmCostCents`).

## Flower-specific mismatch (source-derived)

- Cut windows are June 1–20 (day ≈152), July 1–20 (≈182), Aug 1–20 (≈213), Sep 1–20 (≈244)
  (`src/farmbench/catalog/data/crops/cut_flowers.json`). Only the September cut lies inside the
  `harvest` peak window (240–300).
- Consequence: a "peak cutting crew" hired for June/July/August pays the off-peak $50 base, no
  reliability upcharge, and gets the 14-day ramp; the September hire pays the x1.4 surge and
  gets a 16-day ramp. `seasonalCrewDemand` never runs, so nothing in the engine binds "peak
  cutting demand" to the flower calendar (SL-11).
- Onboarding changes scheduler phase crew hours (1/1.25 fraction) but **not** the flower cut
  booking itself (SL-07, see stage 3 and 4).

## Verdict

- Exposed/Reachable/Executed: pass — candidate depth, surge, bands, cost and rollback verified at
  source.
- Effective: partial — hire/ramp state persists and reduces scheduler crew hours, but the ramp
  and surge are not calibrated to flower cut windows, and `seasonalCrewDemand` is dead.
- Runtime: **not re-probed**.
