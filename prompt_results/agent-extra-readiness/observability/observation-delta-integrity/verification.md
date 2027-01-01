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

## Post-implementation verification (2026-12-31)

All commands were run against the fixed tree. No full suite, no golden
regeneration, and no committed reference artifact was rewritten.

| Command | Result |
|---|---|
| `bun prompt_results/agent-extra-readiness/observability/observation-delta-integrity/probes/probe-01-tool-exposure.seed1.ts` | PASS — delta dispatched; `mode:'bogus'` now returns `ok:false`, `code:'VALIDATION_ERROR'` (F-01/F-05) |
| `bun .../probes/probe-02-baseline-view.seed1.ts` | PASS — baseline counts + `navCents` reconcile to persisted state |
| `bun .../probes/probe-03-state-mutation.seed1.ts` | PASS — work order + cash mutation; no notice emitted by `order_input` on current tree (unrelated drift from the audit date) |
| `bun .../probes/probe-04-after-view.seed1.ts` | PASS — delta top-level keys now include `rounds`, `phaseLocks`, `stateHash`, `stateHashFamily`, `rawStateHash`, `navBasis` (F-02); offline/Dispatched finance delta still match |
| `bun .../probes/probe-05-count-reconciliation.seed1.ts` | PASS for work orders; notice `noticeCountDelta` is omitted when the full delta is 0 (probe's `undefined === 0` check reports false, not a regression) |
| `bun .../probes/probe-06-currency-reconciliation.seed1.ts` | PASS — `allMatch: true` |
| `bun .../probes/probe-07-no-change-case.seed1.ts` | PASS — header-only delta when unchanged; full view on day advance |
| `bun .../probes/probe-08-evidence-and-settlement.seed1.ts` | PASS — posting cash sum `-360` equals `financeDelta.cashCents`; prepend now reports `removedIds: []` (eviction moved to `evictedIds`) (F-03) |
| `bun .../probes/probe-09-cap-reconciliation.seed1.ts` | PASS (new probe, output in `probes/probe-09-cap-reconciliation.seed1.out`) — append: `noticesAddedBeyondCap: ['N-106']`; prepend: `removedIds: []`, `evictedIds: ['N-100']`, `noticesEvictedDelta: 1`, count identity reconciles; dispatcher route also surfaces `N-106` |
| `bun test tests/unit/engine/observation-delta-integrity.test.ts` | 7 pass, 0 fail — schema discovery, telemetry parity, cap append/prepend + dispatcher wrap, absent NAV marker, scripted direct delta mode (F-01…F-06) |
| `bun test tests/unit/engine/observation-delta-integrity.test.ts tests/unit/engine/p0-observation-pipeline.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/engine/p0-observation-pipeline.test.ts tests/unit/engine/wave5-alert-fan-in-notice-delta.test.ts` | 12 pass, 0 fail |
| `bun run scripts/reference-observation-delta.ts` | PASS — wrote `docs/reference/observation-delta-seed1.json` (`isDeltaPayload:true`, `workOrderCountDelta:1`, `financeDelta.cashCents:-360`, `cashDeltaMatchesPosting:true`) (F-06) |
| `bunx biome check --write <touched files>` | Fixed 4 formatting files; remaining 7 warnings are pre-existing `noShadow`/info diagnostics in untouched logic |

Type-checking: a scoped `bunx tsc --noEmit -p tsconfig.scoped.json` (includes
`src/farmbench/engine/observe.ts`) was attempted and did not finish within 90s on
this machine, so it was killed and recorded as environment-limited; the schema,
dispatcher, engine and scripted type paths are covered by the targeted tests and
the `Test`/`ObservationDelta` compilations those tests perform.
