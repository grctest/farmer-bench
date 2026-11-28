# Soil-lab-latency farmer — audit deliverables

**Lens:** soil-test turnaround, sampling-condition uncertainty, nitrate credit, and information dating must deliver delayed, noisy, decision-relevant value rather than instant ground truth.

**Overall verdict:** **PARTIAL** — the lab delay, gate, noise and explicit sampling-condition args are live and correct; the available nitrate credit never settles into soil/cash and never reaches a real `fertilise_field` rate.

This folder is a current-source re-audit. Every claim below was re-verified against `src/` and `lat.md`; gaps resolved by recent source changes are listed as **now-fixed** rather than reported as open findings.

## Stage index

| Stage | Document |
|---|---|
| 1 | [Sampling](01-sampling.md) |
| 2 | [Turnaround](02-turnaround.md) |
| 3 | [Availability gate](03-availability-gate.md) |
| 4 | [Noisy reading](04-noisy-reading.md) |
| 5 | [Credit timing](05-credit-timing.md) |
| 6 | [Dating](06-dating.md) |
| 7 | [Decision](07-decision.md) |
| 8 | [Evidence and settlement](08-evidence-and-settlement.md) |
| — | [README.md](README.md) |
| — | [findings-and-fixes.md](findings-and-fixes.md) |

## Findings at a glance

| ID | Sev | One-line |
|---|---|---|
| S1 | High | Available credit never settles; `appliedNitrateCreditKgHa` stays 0 |
| S2 | Medium | Credit adjusts advisory MRTN band only, not `createFertilizerWorkOrder` |
| S3 | Medium | `scout_field_visit` still does not feed `soilTestSamplingConditions` |
| S4 | Medium | Soil dates bypass `info-state.ts`; staleness reported, not enforced |
| S5 | Low | IDW raster diagnostic-only; absent for standard sampling |
| S6 | Low | `get_soil_status` is a fragile module-level alias |

## Now-fixed (were open in the prior audit)

- **F1 (stale) — agent-supplied sampling conditions dead:** fixed. `soil_test` now validates `samplingConditions` in `field-work.ts:110-142,747-782` (schema at `:659-687`) and passes it to `createSoilTestRecord` → `assessSoilTestSamplingConditions` → `measureComposite`. Runtime-probed: `waterFilledPoreSpace:0.97` produced a `waterlogging` warning and `uncertaintyMultiplier:2` vs baseline `[]`/`1`.
- **F2 (stale) — waterlogging gate unreachable:** fixed via the explicit `waterFilledPoreSpace` arg (`soil-test.ts:70-71,270-288`); runtime-probed above. The state-derived fallback still uses `waterMm/1000` (`field-work-advisory.ts:247`).
- **Stale probe blocker — `get_corn_mrtn_n_rate_band` rejected `previous_crop`:** fixed; `observe.ts:662-666` accepts `previousCropId` or `previous_crop`. Runtime probe returned `OK`.

## Evidence convention

Evidence labels: **source-verified** = direct file/symbol read plus live-caller chain on current source; **runtime-probed** = fixed-seed `--seed 1` probe executed this session (see `evidence/probe-log.md`); **committed-artifact** = design contract from committed `lat.md`/`README.md`/source definitions.
