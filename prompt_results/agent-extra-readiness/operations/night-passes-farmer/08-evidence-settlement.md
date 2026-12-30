# 08 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that nightly
execution holds, or is it cosmetic?

## Contract and source trace

`lat.md/simulation.md#Tick ordering` and `#Farm state and invariants` describe
the deterministic, invariant-checked state commit; `lat.md/finance-night.md`
fixes the Night ledger-posting order. `lat.md/scheduler.md#Standing night
automations` says the runner works "without changing rules or scoring" but
through the engine seams. `lat.md/season-workflows.md` and `README.md` describe
the 365-day scored run.

Source path:

- `src/farmbench/engine/automation.ts#runNightAutomations` returns the next
  state plus `executions`; the scheduler puts those notices into state and
  `lastAutomationNight` into `extendedSystems`.
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` commits the
  state through the normal `runTick` → invariant path.
- `src/farmbench/engine/observe-views.ts#projectAutomationView` exposes
  `lastNight` in the observation.
- `src/farmbench/engine/automation.ts#runNightAutomations` posts maintenance
  and labour through `src/farmbench/engine/ledger.ts#postLedgerEntry`, so
  settlement is real.

## Probe evidence

### Real settlement (`probe-night-passes-capital.seed1`)

One seed-1 Night with three assets:

- cash moved by the expected ledger entries: automation annual maintenance
  330,000¢ and automation labour upkeep 1,350¢, plus livestock feed;
- inventory (layer ration) dropped 2,000 → 1,880 kg and herd feed reserve
  moved;
- asset conditions dropped 100% → 99%;
- the state hash changed and `lastAutomationNight` recorded the executions.

### Multi-day persistence (`probe-night-passes-multiday.seed1`)

Five fixed-seed days:

- `runNightAutomations` fired on every day, in rule order, with
  `lastAutomationNight.day` advancing 1 → 5;
- one `proposed` irrigation work order was created on day 1 and remained
  visible on every later day (`already_scheduled`), so rule output persists in
  state;
- notices grew from 20 to 48 (15 automation notices), so evidence accumulates
  in the notice list but is overwritten in `lastAutomationNight`.

### Year boundary (`probe-night-passes-year-boundary.seed1`)

Staged at day 365 Night (tick 1459), one `end_phase` executed the rule,
produced `WO-AUTO-R-year-0-365` at tick 1459, and rolled the clock to year 1
day 1 morning (tick 1460). The boundary does not drop the runner.

### Observation of last Night (`probe-night-passes-observation.seed1`)

`buildObservation(...).infrastructure.automation.lastNight` exposes day,
yearIndex and the full execution array for the most recent Night. It is
overwritten on the next Night. `get_automation_status` has no `lastNight`
field.

## Reference-artifact check

The committed seed-1 365-day baseline
(`docs/reference/scripted-year-baseline.json`) contains `attempts` (outcome,
opening/terminal NAV, profit, harvested lots, finalHash) and mechanic scenario
runs. It has **no automation rules or executions**. Its
`lensCounterfactuals` contains `storm-outage-automation-farmer`, but that lens
is a power-availability NAV counterfactual
(`src/farmbench/runner/lifecycle-drivers-environmental.ts#powerLens`) that
injects an unbound `auto_feeder` asset and no rule. The scripted driver
(`src/farmbench/runner/scripted-day-loop.ts`,
`src/farmbench/runner/lifecycle-drivers.ts`) never calls `set_automation` or
`buy_automation`. It therefore cannot evidence the Night automation loop at
year scale (finding F9).

## What works

- Night execution is not cosmetic: the state changes, ledger postings and
  work orders settle through the same tick path as any other action, and they
  persist across days.
- The runner works at the year boundary as well as mid-year, and the
  observation exposes last Night's executions.

## What is broken or missing

- **No durable multi-night execution evidence**: `lastAutomationNight` is
  overwritten each Night, and `get_automation_status` does not expose it at
  all (F7). A 365-day agent would have to rely on unbounded/repeating notices.
- **The committed year baseline does not exercise automation** (F9); year-scale
  claims about this loop rest on the 5-day walk and source.
- **No live 365-day dispatcher run** was feasible here; this limitation is
  recorded in `verification.md`.
- A year of a six-rule farm would produce thousands of automation notices
  because advisory/executed notices repeat nightly.

## Fixes

- Keep a bounded ring of the last N Night execution summaries (or expose a
  diff `lastNight` in `get_automation_status`), and stop re-emitting identical
  advisory notices every Night.
- Add an automation scenario to the scripted reference-year driver so the
  committed seed-1 baseline includes at least one bound asset and one standing
  rule.

## Status

- Evidence class: `source-verified`, `runtime-probed`, `reference-artifact`
- Outcome: **partial** — real settlement, but year-scale automation evidence
  is absent from the repository baseline.
