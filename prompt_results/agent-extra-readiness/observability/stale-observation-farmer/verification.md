# Verification

Audit run 2026-12-29 against the current `src/` and `lat.md/` tree. No live
model provider was called. All probes pin `seed = '1'` and are run through the
public dispatcher (`createSession` / `invokeTool`).

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | file/symbol/line resolved in the current tree, with its live-caller chain |
| `runtime-probed-seed1` | dispatcher call on a fresh `--seed 1` run |
| `time-injected-seed1-state` | seed-1 run state with the clock `day`/`ticks` injected (same seed, no full-year simulation) |
| `committed-reference-artifact` | `docs/reference/scripted-year-baseline.json` |

## Probe inventory

All under `prompt_results/agent-extra-readiness/observability/stale-observation-farmer/probes/`:

| Probe | What it exercises | Result |
|---|---|---|
| `probe-01-tool-exposure.seed1.ts` | registry + dispatcher for the three imagery tools; day-1 order and observation slice | all three registered/visible/dispatch OK; satellite expiry day 15, confidence 0.808 |
| `probe-02-date-arithmetic.seed1.ts` | `infoNotExpired` boundary, `addInfoDays` wrap, `compareInfoDates`, `offsetInfoDays`, `imageryFresh`/`imageryExpiry` | inclusive day-15 expiry; cross-year correct; legacy year-crossing fallback mis-dates (F4) |
| `probe-03-stale-alert-timing.seed1.ts` | clock-injected days 1/12/13/14/15/16/17: alert lead, severity, observation slice, prescription rejection | alerts from day 13 (2-day lead), stale from day 16; rejection data drops enabling tool (F1) |
| `probe-04-action.seed1.ts` | fresh `drone_thermal` order + prescription: VRI write, ledger debit, zone settlement; unzoned attempt | factor 0.7 written to both zones, 45,000 debit, 10 mm → 7 mm; unzoned blocked by invariant (F3) |
| `probe-05-sensor-noise.seed1.ts` | `buy_sensor(farm_weather_station)` / `buy_sensor(soil_moisture_probe)`, confidence delta, sensor expiry, re-order correlation | confidence 0.808 → 0.904; probe leaves it unchanged; same-phase re-order identical (F2) |
| `probe-06-live-day-loop.seed1.ts` | live (no injection) day 1 → day 16 via `advance_one_day` and `end_phase` | full transition reproduced live; daysToExpiry 14 → 13 → 2 → 1 → 0 → −1 |
| `probe-07-evidence-settlement.seed1.ts` | committed seed-1 artifact, determinism across two runs, persisted order shape, clock-only staleness | identical seed-1 readings; no imagery mechanic scenario (F6); expiry is clock-derived only |

Each `.seed1.ts` has a matching `.seed1.out` captured from the run.

## Source anchors

| Symbol | File | Live caller |
|---|---|---|
| `infoNotExpired` | `src/farmbench/engine/info-state.ts:342` | `imageryFresh`, `activeSensors`, `activeSubscriptions`, `activeAdviceReads`, `consultationIsFresh`, `adviceSignalFresh`, `staleRead`, `machinery.ts:1060`, `observe-alerts.ts:3454` |
| `offsetInfoDays` | `src/farmbench/engine/info-state.ts:353` | `tools/registry/info-advice.ts:651` (consumed at :807) |
| `imageryAlerts` | `src/farmbench/engine/imagery.ts:364` | `observe-views.ts:7618` (observation fan-in), `tools/registry/imagery.ts:95` |
| `imageryFresh` / `imageryExpiry` / `imageryDaysToExpiry` | `src/farmbench/engine/imagery.ts:87/95/104` | `observe-views.ts:4868`, `tools/registry/imagery.ts:75`, `engine/imagery.ts:277`, `engine/ecosystem-markets.ts:507` |
| `orderImagery` | `src/farmbench/engine/imagery.ts:142` | `tools/registry/imagery.ts:26` → `order_imagery` |
| `applyImageryPrescription` | `src/farmbench/engine/imagery.ts:264` | `tools/registry/imagery.ts:57` → `apply_imagery_prescription` |
| `sensorNoiseMultiplier` | `src/farmbench/engine/info-sensors.ts:203` | `weatherSensorMultiplier` → `engine/imagery.ts:171`, `engine/observe.ts:5686`, `tools/registry/observe.ts:611`; direct at `info-economy.ts:760/1063` |
| `setVariableIrrigation` / `settleVariableIrrigation` | `src/farmbench/engine/variable-irrigation.ts:136/101` | `engine/imagery.ts:308`, `engine/water-rights.ts:1890`, `tools/registry/crop-animal-expansion.ts:304` |
| `buildObservation` | `src/farmbench/engine/observe.ts:5509` | `tools/registry/observe.ts` → `get_observation` |
| `imageryObservation` | `src/farmbench/engine/observe-views.ts:4868` | `buildObservation` field projection |

No zero-caller helper was found among the symbols named by the prompt/docs.

## Anchor checks

- `lat.md/information-programs.md#Information dating` — resolved (read in full).
- `lat.md/crops.md#Precision imagery and decision support` — resolved (read in
  full).
- `README.md` — read in full.
- The remaining non-test `lat.md` docs were searched for imagery/freshness/
  expiry claims (`order_imagery`, `apply_imagery`, `imageryAlerts`,
  `infoNotExpired`, `freshness`); relevant hits in `tools.md`,
  `tool-catalog.md`, `precision-agronomy.md`, `marketing-channels.md`,
  `invariants.md` and `state-seams.md` were read in context.
- All cited source files exist and the named symbols are exported/defined at
  the cited locations; the prompt's four named anchors (`infoNotExpired`,
  `imageryAlerts`, `sensorNoiseMultiplier`, `buildObservation`) all resolve
  and have live callers.

## Limitation: no full 365-day live dispatcher year

A full 365-day live dispatcher run is infeasible in this environment (~10–15 s
per simulated day → ~1 h for a year; measured: `advance_one_day` ≈ 15 s,
`end_phase` sleep ≈ 5 s/day). This audit therefore used:

1. a live dispatcher loop over 15 simulated days
   (`probe-06-live-day-loop.seed1.ts`: day 1 → day 16), covering the whole
   freshness lifecycle once;
2. deterministic seed-1 dispatcher probes against clock-injected state copies
   for the day 1/12/13/14/15/16/17 boundary (`probe-03`), and for day 20
   (`probe-07`);
3. the committed seed-1 reference artifact
   (`docs/reference/scripted-year-baseline.json`) for year-scale context.

Consequences of the limitation:

- We did not observe a full season of repeated refresh cycles (e.g. an agent
  re-ordering 24× across a year). Correctness of the per-order arithmetic,
  inclusive boundary, alert lead and rejection is demonstrated directly on
  real seed-1 state over one full validity window.
- Year-scale net-asset-value impact of buying/refreshing imagery is **not**
  measured; the committed seed-1 artifact contains no imagery/sensor scenario
  (**F6**).
- The `probe-03` alert/rejection rows before day 13 are clock-injected, not
  ticked; the same boundary is independently confirmed by the live loop in
  `probe-06`.

## Reproduce

```sh
cd /workspace/farmer-bench
for p in prompt_results/agent-extra-readiness/observability/stale-observation-farmer/probes/*.seed1.ts; do
  bun "$p" > "${p%.ts}.out" 2>&1
done
```

