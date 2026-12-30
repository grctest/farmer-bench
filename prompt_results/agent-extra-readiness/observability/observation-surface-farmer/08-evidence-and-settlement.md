# 08 — Evidence and settlement

## Contract

The question for this stage: does a fixed-seed run produce observable evidence
that every actionable slice appears and is genuinely functional (real state
mutation and settlement, not a notice-only result)? `lat.md/tools.md#Observations`
and `lat.md/finance.md` say the observation is state-derived and the cash-flow
wall uses the same `upcomingObligationItems` as `get_upcoming_obligations`;
`lat.md/runner-internals.md#Observation and result caching` says result sizing
attaches `canonicalHash` so a preview is auditable.

## What works

Every observed action in probes 02/08 settled real state:

| Action | Before | After |
|---|---|---|
| `husbandry_task` feed | feedReserveKg 0 | feedReserveKg 6.6, ledger postings +1 |
| `husbandry_task` water | waterReserveL 0 | waterReserveL 15 |
| `order_input` layer-ration 10 | cash 10,000,000; scheduled 0 | cash 9,999,658; scheduled 1; `pendingInputs` 1 (partial fill 9 kg) |
| `hire_worker` W-1 | workers 0 | workers 1; cash 9,993,408 |

(`probes/probe-08-settlement-effects.seed1.out`; `probes/probe-02-inputs-readiness-cash.seed1.out`.)

- Observation evidence updates after each action: the herd-care `due` list
  changes, `pendingInputs` becomes visible and then clears on the delivery
  morning, and `readiness.crew` gains the worker (probe 05).
- `get_observation` returns `stateHash` and `navBasis` on every read, and
  `settlementBasis.persistedIds` vs `projectionIds` keeps advisory projections
  out of settlement (`src/farmbench/engine/observe.ts#buildObservation`).
- Phase loop evidence: `probes/probe-05-phase-loop.seed1.out` shows the
  observation hash changes at every interactive phase (`morning`,
  `afternoon`, `evening`) and at the next-day `morning`; the fourth (night)
  phase is non-interactive (`PHASE_WINDOWS.night.interactive: false`,
  `src/farmbench/engine/clock.ts`) and the dispatcher advances through it.
- Determinism: the committed seed-1 scoped reference exists in
  `docs/reference/scripted-year-baseline.json` (`finalHash:
  362bcd64…`, outcome `completed`, 365 days, all 1 field-year, seed 1).

## What is broken or missing for an AI agent

1. **The per-reason readiness evidence is not observable (F-01/F-02).** State
   knows each care stamp, but the observation collapses it; so the year-scale
   claim "every actionable slice appears" holds for the slice, not for the
   decision it must enable.
2. **Year-scale behaviour is only partially evidenced (limitation).** A full
   365-day live dispatcher run was not executed (see verification.md). The
   committed 365-day seed-1 scripted baseline reports:
   - `outcome: completed`
   - `openingNavCents: 35110638`
   - `terminalNavCents: 12064668`
   - `profitCents: -23045970`
   - `harvestedCropLots: 0`

   So the seed-1 full-year reference is **unprofitable** and harvested no crop
   lots. That is not an observation-surface defect by itself (this audit is not
   about broad profitability), but it means this audit cannot claim that the
   observation surface supports a profitable seed-1 year; the committed
   reference does the opposite.
3. **Observation completeness is only confirmed at the opening and for a few
   simulated days.** Conditional slices (`apiary`, `manureReadiness`,
   `flowerEnterprise`, etc.) were verified by source and (for aquaculture) a
   constructed seed-1 state, not by naturally reaching those states inside a
   full live year.
4. **Notice-only / truncated evidence.** The cache-key gap (F-07) can return an
   `activity.transcript` whose `deltas` belong to a different transcript when a
   caller passes colliding entries; in a real session the tick/round/toolCalls
   progression makes this unlikely, but it is the only path where the
   observation can disagree with the state without a new state object.

## How to fix

- Fix F-01/F-02 so the readiness slice carries per-reason due days and the
  `husbandry_task` task name; the settlement value of the slice is then
  measurable (feed/water/bedding/pen-cleaning actions all settle).
- Add a mutating probe/test that walks a fixed seed across the four-phase
  clock for a small number of days and asserts that every observation slice
  whose state seam is active is present and has a resolvable tool hint.
- Re-run a bounded `scripted_farm_year` reference (or at least a multi-day
  dispatcher loop) after the F-01/F-02/F-03 fixes and record whether
  `readiness.herdCare` continues to change across days; keep the 365-day run
  as a separate calibration task, not an observation-surface gate.

## Evidence

| Claim | Evidence |
|---|---|
| Actions mutate real state and settle | `probes/probe-08-settlement-effects.seed1.out`, `probe-02-inputs-readiness-cash.seed1.out` |
| Observation refreshes across phases | `probes/probe-05-phase-loop.seed1.out` |
| Seed-1 committed year completes, unprofitable, 0 harvested lots | `docs/reference/scripted-year-baseline.json` (attempt seed 1) |
| Phase-night non-interactive | `src/farmbench/engine/clock.ts#PHASE_WINDOWS` |
| Settlement basis metadata | `src/farmbench/engine/observe.ts#buildObservation` (`settlementBasis`) |

Evidence classes: `runtime-probed`, `committed-artifact`, `source-verified`.

