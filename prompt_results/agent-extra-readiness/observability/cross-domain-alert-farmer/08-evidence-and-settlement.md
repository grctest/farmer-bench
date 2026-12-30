# 08 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that
alert ordering and uniqueness hold, or is the mechanic cosmetic?

## What the design says

`lat.md/tools.md#Observations` says the alert list is rebuilt per round from
state; `lat.md/simulation.md#Phase clock` says the season is 365 days × 4
phases (1,460 ticks) with `MAX_ROUNDS_PER_DAY = 40`; `lat.md/state-model.md#
Active domains` says domain state is the evidence for activation.

## Verdict

The alert mechanics are **not cosmetic**: every `get_observation` re-derives
alerts from persisted `FarmState` through the same pure fan-in, and live tool
calls that change state change the alert list (create, rank and clear) on the
very next read.

## Evidence produced (runtime-probed, `--seed 1`)

| Observation point | Alerts | Severities | Sorted | Dup ids |
|---|---|---|---|---|
| Day 1 morning (fresh) | 18 | high 1, medium 11, low 6 | yes | none |
| Day 3 morning (after `end_phase`/`end_day`) | 28 | high 1, medium 11, low 16 | yes | none |
| Day 3 after `buy_livestock` + `manage_livestock treat` | 36 | critical 1, high 3, medium 15, low 17 | yes | none |
| Day 13 after `end_phase wake_in_days=12 interrupt=none` | — | critical 0 (withdrawal cleared) | — | — |

Additional invariants confirmed:

- Dedupe probe: injecting duplicate `event:` ids into the same seed-1 state
  collapses to one row at the higher severity and leaves the list sorted.
- Prompt-cap probe: `selectPromptAlerts` on the 36 alerts yields 36 unique rows,
  no duplicates, critical at rank 0, so a 25-row prompt slice keeps it.
- Reconciliation probe: the one row produced by `zoneBriefingAlerts` is
  present in `observation.alerts`.

## What cannot be claimed (limitations)

1. **No live 365-day dispatcher run.** A full live year was not executed; the
   clock cost measured in this environment is ≈15 s per simulated day (≈81 s
   for a 12-day `wake_in_days` skip). Year-scale evidence therefore relies on
   the committed reference artifact
   `docs/reference/scripted-year-baseline.json` (seed 1, 365 days, scripted
   driver): `outcome: completed`, `openingNavCents: 35110638`,
   `terminalNavCents: 12064668`, `profitCents: -23045970`,
   `harvestedCropLots: 0`. That artifact has no alert-fan-in telemetry, so it
   cannot prove alert ordering over a whole season.
2. **Late-activating critical alert** was exercised by a mid-run herd
   acquisition on day 3 of a seeded dispatcher session, not by a calendar-late
   activation. The code path is the same (state-gated feed → fan-in → sort).
3. Profitability of a full year is out of this narrow lens; the negative
   seed-1 reference number is noted only for completeness.

## Status

- **Pass for the observable mechanic; year-scale alert claims are bounded.**
  The fan-in is live, deterministic, ordered and unique across every seeded
  state probed, and the critical alert both appears and settles through public
  tools.
- Evidence class: `runtime-probed` + `source-verified`; year-scale artifact is
  `doc-artifact-backed` (scripted driver, not dispatcher).

