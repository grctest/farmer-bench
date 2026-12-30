# Verification

Re-derived against the current `src/` and `lat.md/` tree on 2026-12-29 for the
`interaction/11-wear-breakdown-capacity-farmer` prompt.

## Evidence classes

- `source-verified` — file, symbol, exports and live-caller occurrences checked
  in `src/`.
- `runtime-probed` — fixed-seed (`--seed 1`) public-dispatcher probe run with
  `createRun({seed:'1'})` → `createSession` → `invokeTool`.
- `reference-artifact` — committed `docs/reference/scripted-year-baseline.json`.

No live model provider was invoked.

## Limitation (year scale)

A full 365-day live dispatcher year is impractical here (≈8–15 s per simulated
day → 1–1.5 h per year; the task note confirmed ~10 s+ per day). Year-scale
evidence is therefore taken from:

- the committed seed-1 / seed-3 reference artifacts
  (`docs/reference/scripted-year-baseline.json`), and
- fixed-seed day-scale probes (`probes/`).

This does **not** replace a full 365-day replay; findings about year-long
behaviour (notably F1) are derived from the deterministic state stamp and the
day-scale probe, not a completed 365-day run.

## Prompt anchor resolution

| Anchor | File | Symbol | Exported | Live caller |
|---|---|---|---|---|
| `engine/machinery.ts#applyMachineWear` | yes | yes | yes | `machinery-system.ts` L549/570; `inputs.ts` L998; `registry-livestock.ts` L1855 |
| `.../machinery.ts#rollBreakdown` | yes | yes | yes | `machinery-system.ts` L502; `registry-livestock.ts` L1862 |
| `.../machinery.ts#machineGrounded` | yes | yes | yes | `capacity.ts` L437; `machine-capability.ts` L207; etc. |
| `.../machinery.ts#repairQuoteCents` | yes | yes | yes | `machinery.ts` L1123; `machinery-repair.ts` L337; `shop.ts` L354 |
| `.../machinery.ts#repairPartsDelayDays` | yes | yes | yes | `repairDowntimeDays` L1083 |
| `.../machinery-system.ts#MACHINE_LAY_UP_NOTICE` | yes | yes | yes | `machinery-system.ts` L2695; `machinery-logistics.ts` L1708 |
| `.../scheduler/capacity.ts#capacityResourcesForState` | yes | yes | yes | `scheduler.ts` L201; `dispatcher.ts` L441; many |
| `.../observe.ts#buildObservation` | yes | yes | yes | `observe-views.ts`, `observe.ts` L1079 |

Doc anchors resolved: `lat.md/machinery-labor.md#Machinery wear`,
`lat.md/scheduler.md#Capacity`, `lat.md/machinery-labor.md#Acquisition and
auctions`, `lat.md/finance.md#Ledger`.

## Probe index

| Probe | Runtime | Output |
|---|---|---|
| `probes/probe-01-orientation-acquisition.seed1.ts` | yes | `…seed1.out` |
| `probes/probe-02-wear-breakdown.seed1.ts` | yes | `…seed1.out` |
| `probes/probe-03-layup.seed1.ts` | yes | `…seed1.out` |
| `probes/probe-04-repair-delay.seed1.ts` | yes | `…seed1.out` |
| `probes/probe-05-reference-artifacts.seed1.ts` | yes | `…seed1.out` |

Probe determinism notes:

- Probe-02/04 mutate state (`condition`, `readyTick`) to reach a scenario in one
  phase; the mutations are stated in the probe headers and each reading comes
  from a public tool call. Without injection, a breakdown happened naturally on
  seed 1 tick 0, so the breakdown path is genuinely observed.
- Probe-03/04 depend on the day-1 Night pass; repeated runs produced identical
  layout.

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| F1 | critical | auto day-1 lay-up zeroes machine capacity for the rest of the year |
| F2 | high | breakdown auto-repair is free and emits no notice |
| F3 | high | four machine lenses are one collapsed counterfactual |
| F4 | medium | lay-up uses calendar-only freeze while wear uses temperature |
| F5 | medium | slot loss cause not broken out; asset watch names `repair_machine` for laid-up |
| F6 | medium | repair spend not published by machinery tools/observation |
| F7 | low | `repair_machine` returns two quotes ~25× apart |
| F8 | low | breakdown resume is deferred one tick; resume list empty |
| F9 | low | doc-named `recordMachineDistanceKm` has no live caller |

Coverage: 9 findings; all have a file/symbol live-caller chain and/or a
`--seed 1` probe.
