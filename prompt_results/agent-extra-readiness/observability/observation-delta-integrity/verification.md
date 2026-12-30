# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree,
with fixed-seed `--seed 1` dispatcher probes.

## Evidence classes used

| Class | Meaning in this report |
|---|---|
| `source-verified` | Read the named `src/` file/symbol and traced its live callers |
| `runtime-probed-seed1` | Executed a `--seed 1` dispatcher probe under `probes/` |
| `seed1-state-fixture` | `--seed 1` state with synthetic notices injected to bind the 100-notice cap (`probe-08` part B only) |
| `committed-reference-artifact` | `docs/reference/scripted-year-baseline.json` year-scale context (no delta trace) |

No live model provider was called.

## Source symbol anchors

| Anchor | File present | Symbol present | Live caller chain |
|---|---|---|---|
| `src/farmbench/engine/observe.ts#observationDelta` | yes | yes (line 6598) | `src/farmbench/runner/dispatcher-transcript.ts:370` ← `dispatcher.ts:1086-1090`; exported in `public/engine.ts` / `engine-core.ts` |
| `src/farmbench/engine/observe.ts#ObservationDelta` | yes | yes (line 4915) | returned by `observationDelta`; imported by `observe-alerts.ts:207`, `public/engine.ts`, `public/engine-core.ts` |
| `src/farmbench/engine/observe.ts#noticeCountDelta` | yes | local const (line 6644) | computed inside `observationDelta`; not a published helper (no export required) |
| `src/farmbench/engine/observe.ts#financeDelta` | yes | local const (line 6610) | computed inside `observationDelta`; not a published helper |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes (line 5509) | `registry/observe.ts:350` (`get_observation`), `runner/delegation.ts:123`, `runner/play.ts:176`, validity performance |
| `src/farmbench/runner/dispatcher-transcript.ts#observationModeFromArgs` | yes | yes (line 322) | `dispatcher.ts:1090` |
| `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` | yes | yes (line 336) | `dispatcher.ts:1086`, `runner/scripted.ts:1015` |

No required anchor in this report is a zero-caller published helper.

## Source files inspected

- `src/farmbench/engine/observe.ts` (observation, delta, buildObservation)
- `src/farmbench/engine/observe-views.ts` (`MAX_OBSERVED_NOTICES`, notice cap, work-order filter)
- `src/farmbench/engine/observe-alerts.ts` (`optionalChanges`, `recordChanges`)
- `src/farmbench/runner/dispatcher.ts` (`invokeTool`, `withObservationRounds`)
- `src/farmbench/runner/dispatcher-transcript.ts` (mode parser, session context, delta baseline)
- `src/farmbench/runner/scripted.ts` (`invokeDirectTool`)
- `src/farmbench/tools/registry/observe.ts` (`get_observation` registration + schema)
- `src/farmbench/tools/input-schema-fallbacks.ts` (`toolArgSchema`)
- `src/farmbench/tools/tool-codes.ts` (`withObservationRounds`)
- `src/farmbench/engine/state/nav.ts` (`terminalNavCents`)

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/tools.md#Observations` | yes |
| `lat.md/runner-internals.md#Observation and result caching` | yes |
| `lat.md/finance.md#Night settlement` | yes |
| `lat.md/providers.md` (`get_observation({mode:'delta'})` routing) | yes |

## Probe inventory

All scripts/outputs are in
`prompt_results/agent-extra-readiness/observability/observation-delta-integrity/probes/`.

| Probe | Purpose | Class | Result |
|---|---|---|---|
| `probe-01-tool-exposure.seed1` | registry/schema/mode/dispatch exposure | `runtime-probed-seed1` | PASS; `mode` in schema; bogus mode accepted (F-05) |
| `probe-02-baseline-view.seed1` | baseline counts + cash/debt/NAV | `runtime-probed-seed1` | PASS |
| `probe-03-state-mutation.seed1` | notice + work-order + cash mutation | `runtime-probed-seed1` | PASS |
| `probe-04-after-view.seed1` | delta payload selection + parity with offline delta | `runtime-probed-seed1` | PASS; telemetry dropped (F-02) |
| `probe-05-count-reconciliation.seed1` | count delta vs `changes` ids | `runtime-probed-seed1` | PASS |
| `probe-06-currency-reconciliation.seed1` | `financeDelta` vs before/after `buildObservation` | `runtime-probed-seed1` | PASS |
| `probe-07-no-change-case.seed1` | empty delta / new-day full view | `runtime-probed-seed1` | PASS |
| `probe-08-evidence-and-settlement.seed1` | posting evidence + capped notice slice | `runtime-probed-seed1` + `seed1-state-fixture` | PASS part A; F-03 part B |

## 365-day limitation

A full 365-day live dispatcher year costs ~10 s+ per simulated day in this
environment, so it was not run. Year-scale claims rest on:

- the committed seed-1 reference artifact
  `docs/reference/scripted-year-baseline.json` (seeds 1–3 complete 365 days;
  it records outcomes only, **no observation-delta trace**);
- source verification that the scripted 365-day driver
  (`src/farmbench/runner/scripted.ts#invokeDirectTool`) calls
  `observationWithSessionContext` without `mode`, i.e. full views only;
- the short fixed-seed `--seed 1` dispatcher probes above, which exercise the
  same `buildObservation` → `observationDelta` seam on real world state.

This gap is recorded as **F-06** and is not claimed as verified at year scale.

## Note on unrelated pre-existing test failure

Running `bun test tests/unit/tools/leakage.test.ts` shows one failure in
`observation leakage > summarizes current-day activity, active alerts, and
near-term deadlines` (unexpected `lease_rent` / `insurance:rma:sales_closing`
deadlines). That failure is pre-existing and unrelated to the
`observationDelta` scope; it was not modified.

## Summary

- Source anchors checked: 7; missing: 0; zero-caller published helpers: 0.
- `lat.md` references resolved: 4/4.
- Probes executed: 8 (seed 1, no live model).
- Findings: 6 (3 Medium, 3 Low).
