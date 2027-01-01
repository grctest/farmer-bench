# Verification

Re-verified on 2026-12-29 against the current `src/`, `lat.md/` and committed
reference artifacts for `prompts/extra-prompts/interaction/07-seam-ordering-farmer.md`.
Re-verified after the fixes on 2026-12-31 (commands and results below).

## Re-verification (2026-12-31, post-fix)

| Command | Result |
|---|---|
| `bun test tests/unit/engine/seam-ordering.test.ts` | **5 pass, 0 fail** (13 expects, ~2.8 s) |
| `bun test tests/unit/engine/tick.test.ts` | **6 pass, 0 fail** (25 expects, ~2.8 s) |
| `bun test tests/unit/engine/tick.test.ts tests/unit/engine/tick-completeness.test.ts` | 11 pass, **2 fail** — both in `tick-completeness.test.ts` (`validation can be skipped...`, `facade validates Night closes...`): an unrelated working-tree change makes `assertSummaryInvariants` reject duplicate parcel ids even with `validate: false`. Not caused by the seam work; left untouched. |
| `bunx biome check` on the 14 touched/related source/test files | exit 0, **0 errors**, 14 pre-existing warnings (e.g. shadowed `state` in tick.test.ts) |
| `bun prompt_results/.../probes/probe-01-orientation-canonical-order.seed1.ts` | exit 0 — `fieldConditionsIndex: 3`, `schedulerIndex: 4`, `producerBeforeConsumer: true`; swapping throws `fieldConditions is out of order`; `trafficableSourceTick: 1` after one tick |
| `bun prompt_results/.../probes/probe-02-same-tick-seam.seed1.ts` | exit 0 — freeze direction `schedulerSawTrafficable: false`, thaw direction `true`; `consumerSawFreshProducerValue: true` in both |
| `bun prompt_results/.../probes/probe-03-determinism-replay.seed1.ts` | exit 0 — clean replay hashes match (`e2e22b8d…`, `0fbd872e…`); seam replay scheduler sequence `[false,false]` matches and hashes match |
| `bun prompt_results/.../probes/probe-04-year-evidence.seed1.ts` | exit 0 — `rulesetMatchesCurrent: false`, `hasOrderingTelemetry: false` (stale artifact documented, not regenerated) |
| `bun prompt_results/.../probes/probe-05-order-progression.seed1.ts` | exit 0 — stale-true saturated field now `paused_weather`, `progressPct: 0` (was 39.29%) |
| `lat check` | reports 279 errors repo-wide (pre-existing sections missing/paragraph limits in other workers' files); **zero** errors reference `field-conditions.ts`, `simulation.md`, `design-decisions.md`, or `seam-ordering.test.ts` |
| full test suite / repo-wide `bun run types` | **not run** (out of scope; killed nothing long-running) |

Probe `.out` files for probes 01, 02, 03 and 05 were refreshed from these runs;
`probe-04` output is unchanged by the fixes.

## Evidence classes used

| Class | Meaning | Where |
|---|---|---|
| `source-verified` | file/symbol trace with a live caller chain | sections 1–9 below |
| `runtime-probed` | fixed-seed `--seed 1` dispatcher/engine probes executed now | `probes/probe-01..05-*.seed1.out` |
| `doc-anchor` | `lat.md` path + heading resolved against current tree | doc table below |
| `reference-artifact` | committed seed-1 baseline read (not re-run) | `probe-04` |

## Runtime probes

All probes were executed with `bun` and are reproducible:

| Probe | Script | Output | What it measured |
|---|---|---|---|
| 01 | `probes/probe-01-orientation-canonical-order.seed1.ts` | `.out` | observation trafficability + source-tick stamp; `CANONICAL_SYSTEM_ORDER` indexes; reorder rejection; one real `end_phase` |
| 02 | `probes/probe-02-same-tick-seam.seed1.ts` | `.out` | scheduler-observed vs agronomy-written trafficability in the same tick, both directions; post-tick observation stamp |
| 03 | `probes/probe-03-determinism-replay.seed1.ts` | `.out` | two independent seed-1 sessions, canonical hashes + scheduler staleness sequence |
| 04 | `probes/probe-04-year-evidence.seed1.ts` | `.out` | committed seed-1 reference year, ruleset match, ordering telemetry presence |
| 05 | `probes/probe-05-order-progression.seed1.ts` | `.out` | work-order progress on saturated soil with stale-true vs fresh-false flag |

Observed tick cost: ~3–5 s per `end_phase` in this environment (consistent with
the committed `tickP95Ms` of ~6.3 s).

## 365-day limitation

A full live 365-day dispatcher year was **not** run: 1,460 ticks at ~3–5 s per
tick is ~1.5–2 h, which is impractical here. Instead:

- the seam was probed with short fixed-seed `--seed 1` runs (probe-01..03, 05);
- year-scale evidence was read from the committed seed-1 artifacts
  (`docs/reference/scripted-year-baseline.json` and
  `realism/baseline/2026-12-01/baseline.perf.json`) via probe-04;
- that limitation is carried into findings F5 (the reference artifact is stale:
  `ruleset: "standard"` vs current `realism_v1`, 0 harvested crop lots, no
  ordering telemetry).

## Source anchors

| Anchor | File | Symbol | Exported | Occurrences in `src/farmbench` | Live caller |
|---|---|---|---|---|---|
| `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` | yes | yes | yes | 8 | `SYSTEM_INDEX` in `tick.ts:62`; re-exported in public barrels |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 9 | `facade.ts:344` (only live src caller) |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | yes | 6 | `systems.ts:255` |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | yes | 7 | `createSchedulerSystem` at `scheduler/index.ts:2545` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 24 | `tools/registry/observe.ts:350` (and others) |
| `src/farmbench/engine/systems.ts#standardSystemNames` | yes | yes | yes | 8 | `facade.ts:332`, `dispatcher.ts:480` |
| `src/farmbench/engine/systems.ts#createStandardSystems` | yes | yes | yes | 7 | `facade.ts` (system-set cache), `dispatcher.ts` (`createSession`) |
| `src/farmbench/engine/tick.ts#assertSameSystemSet` | yes | yes | yes | 2 | `runTick` (`tick.ts:93`) |
| `src/farmbench/engine/tick.ts#validateSystemOrder` | yes | yes | no (private) | 2 | `runTick` (`tick.ts:95`) |

No zero-caller doc-named helper was found in this lens. `trafficableSourceTick`
has no decision consumer (advisory only) — recorded as F2.

## doc anchors

| Reference | Resolved |
|---|---|
| `lat.md/simulation.md#Tick ordering` (line 17) | yes |
| `lat.md/simulation.md#Determinism` (line 25) | yes |
| `lat.md/architecture.md#Rulesets and comparability` (line 43) | yes |
| `lat.md/scheduler.md#Scheduling loop` (line 57) | yes |
| `lat.md/weather.md#Work windows` | yes |

## Probe commands

```
bun prompt_results/agent-extra-readiness/interaction/seam-ordering-farmer/probes/probe-01-orientation-canonical-order.seed1.ts
bun prompt_results/agent-extra-readiness/interaction/seam-ordering-farmer/probes/probe-02-same-tick-seam.seed1.ts
bun prompt_results/agent-extra-readiness/interaction/seam-ordering-farmer/probes/probe-03-determinism-replay.seed1.ts
bun prompt_results/agent-extra-readiness/interaction/seam-ordering-farmer/probes/probe-04-year-evidence.seed1.ts
bun prompt_results/agent-extra-readiness/interaction/seam-ordering-farmer/probes/probe-05-order-progression.seed1.ts
```

## Note on probe-02 / probe-05 construction

The soil condition (frozen or saturated water) is injected into the seed-1
state to force a single-tick flip; the `trafficable` flag itself is then
computed by `createAgronomySystem` from that soil, not preset. The scheduler is
wrapped (its real `run` is still called) only to record the value it read. This
is the same construction the repository's own
`tests/property/engine/pass-distance.test.ts:91` uses to test the trafficability
gate.

