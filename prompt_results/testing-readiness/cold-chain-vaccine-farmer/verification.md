# Verification log — cold-chain vaccine farmer

## What was run

All runtime probes ran through the human play loop with `--seed 1`; no test suite, coverage,
benchmark script or live model provider was used.

```
bun -e 'import { vaccineEfficacy } from "./src/farmbench/engine/vaccine-efficacy.ts"; ...'
bun src/farmbench/cli.ts play --seed 1 --script /tmp/opencode/coldchain4.txt
```

`coldchain4.txt` (scratch, outside the repo): `report_grid_outage days=12`, eleven `day`
commands, then `manage_herd_work status`, `schedule_health_programme vaccinate`,
`run_herd_diagnostic vaccinate`, `get_herd_health_status`, `manage_herd_work status`.

An earlier partial script (`coldchain3.txt`, 33 `phase` commands) also reached 3 outage nights
and read fridge 16 °C / 2 excursions / efficacy 0.8 before its round budget was spent.

## Runtime observations (seed 1, layer flock H-001)

| Probe | Observed |
|---|---|
| `vaccineEfficacy` at excursions 0/1/5/9/10/12 | 1 / 0.9 / 0.5 / 0.1 / 0 / 0 |
| 3 outage nights | fridge 16 °C, 2 excursions, efficacy 0.8 |
| 11 outage nights | fridge 20 °C, 10 excursions, efficacy 0 |
| `run_herd_diagnostic vaccinate` at efficacy 0 | `OK`, `result: 1`, `vaccineEfficacy: 0`, `vaccineEffective: false` |
| `get_herd_health_status` after that | task complete, lastDone day 12, result 1, due [], `coveragePct: 100` |
| `manage_herd_work status` | fridge 20 °C, 10 excursions, `vaccineEfficacy: 0`, fridge alert |

The vaccination record itself is not exposed by these readouts; the "no record" half of the
finding is source-verified: `vaccinateHerd` is called only in the `effective` branch
(`herd-health-programme.ts:346-353`).

## What was read

- Root `README.md`.
- Non-test `lat.md` docs read in full: `livestock-systems.md` (including
  `#Vaccine efficacy after fridge excursions`), `compliance-trade.md`,
  `environmental-systems.md`, `enterprise-economics.md`, `tool-catalog.md`, `tool-domains.md`,
  `scoring.md`, `invariants.md`, `state-model.md`, `simulation.md`, `finance-night.md`,
  `livestock.md`.
- Source: `vaccine-efficacy.ts`, `herd-work.ts`, `herd-health-programme.ts`,
  `livestock-disease.ts`, `livestock-health.ts`, `livestock-tick.ts` (disease call site),
  `power-system.ts`, `labor-system.ts` (Night pass), `tick.ts` (system order),
  `state/invariants.ts`, `state/invariants-livestock.ts`, `state/invariants-extra.ts`,
  `state/herd-state.ts`, `observe.ts` (herd-work view), `tools/registry/herd-work.ts`,
  `tools/registry/herd-health.ts`, `engine/care.ts`.

## What was not re-probed

- An actual disease infection and loss after a failed vaccination (the 11-day probe drew no
  infection); the risk-multiplier effect is source-verified.
- A successful vaccination in the same probe (efficacy was already 0); the efficacy-1 path is
  source-verified and the deterministic roll is `uniform < 1`.
- Invariant rejection of corrupt state (no safe way to inject it through the play surface; the
  invariant code is source-verified).
- No full scored run was executed.
