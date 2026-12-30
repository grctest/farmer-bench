# Stage 13 — Profit, invariants and repeatability

**Verdict: source-verified mechanics; economic viability NOT verified.**

Evidence class: **source-verified** (mechanics). **Runtime-probed: no** — no
fixed-seed dispatcher run was executed, so neither technical run-success nor
planter profitability is claimed.

## Persona / experiment record (for any future probe)

- Seed: `farmbench` (engine default; `createRun` publishes the seed via
  `publishWeatherSeed`).
- Ruleset: `standard`.
- Opening scenario: standard starting state (`buildStartingState`).
- Horizon: 1 × 365-day crop year (and a second year for memory checks).

## What the source supports

| Loop leg | Persisted/invariant support | Source symbol | Class |
|---|---|---|---|
| Cost stack | Purchase 25,000 $ equivalent `2600000` c or lease `58500` c/mo; seed `28` c/lb × `2200` lb/ac; N reference `200` lb/ac; diesel on the tractor at 120 c/L + 15 c/L delivery | catalog + `machinery.ts` | source-verified |
| Stand / grade booked | `applyCropWorkOrderCompletion` books population, seed quality and yield potential; `potatoBlightQuality` and `potatoExcessNitrogenGradeFactor` feed the lot grade | `crop-completion.ts`, `crop-quality.ts` | source-verified |
| Condition memory | `condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `calibrationDays`, `laidUp`, `layUpYearIndex` persist on `MachineState` across ticks, phases and the year boundary | `src/farmbench/engine/state/land-state.ts` | source-verified |
| Service memory | `machineHoursUntilService` counts down; `lastServiceEngineHours` resets on service; odometer resets on service | `machinery.ts`, `machinery-system.ts` | source-verified |
| Calibration memory | `calibrationDays.planter` persists; the 365-day interval lapses across seasons unless recalibrated | `calibration.ts` | source-verified |
| Invariants | `assertStateInvariants` post-invoke and per tick; `postLedgerEntry` balanced | `dispatcher.ts`, `tick.ts`, `ledger.ts` | source-verified |
| NAV | `scoreFarmRun` counts either the machine asset (`resaleValueCents`) or the sale proceeds once, never both | `scoring.ts#scoreFarmRun` | source-verified |
| Guard paths fail safely | see Stage 12 | Stage 12 | source-verified |

## What is NOT established

- **Repeatability of a full 365-day run**: the mechanics above persist across
  year boundaries by construction (persisted fields, not in-memory stores), but no
  fixed-seed run reached terminal state in this audit.
- **Economic viability**: not inferred from the scripted reference or from one
  seed. A real test would need the per-run potato stand, grade and resale to
  reconcile against the cost stack above.
- **Second-season memory**: the fields are persisted, so the design supports it,
  but this was not exercised.

## Why the two known rate caveats matter economically

- PLANTER-01 (published rate = nameplate 3 ac/h) can cause the agent to
  under-budget field time on a worn unit.
- F-01 (leased planter arrives uncalibrated) directly costs 12% of stand
  population on a leased unit's first pass unless the agent spends a calibration
  action — a real economic difference between buy and lease.

## Recommendation for the next pass

Observe the restriction against a live probe; if an operator authorizes one, run a
minimum fixed-seed dispatcher probe that: buys used and new planters, attaches to a
150 hp tractor, plants potato with on-hand seed, checks the stand after
completion, then services and auctions the unit and reconciles NAV.