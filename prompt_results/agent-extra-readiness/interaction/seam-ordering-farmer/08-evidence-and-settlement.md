# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that producers precede consumers, or is the ordering cosmetic?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| Smoke phases advanced | 4, `ticks: 4` | `bun run farmbench smoke --seed 1` |
| Ticks in no-op year | 1460 (365 × 4) | `bun run farmbench run --seed 1` (`steps`) |
| Terminal NAV | 20,052,656 cents | same run, both replays |
| Terminal no-op hash (stable window) | `5be0f980e8e0ecbefa2941d9593bd600d82b64c43999657100ffaf1e6ca979fa` | two consecutive CLI replays |
| Engine instrumented hash | `8276a8c9…` (both in-process replays) | `probe-seam.ts` |
| Same-tick consumer/producer divergence | 9 of 1460 ticks | instrumented `runTick` replay |
| Flood-case work order (canonical) | `complete` on stale `trafficable: true` | `probe-seam.ts.sameTickCase` |
| Flood-case work order (agronomy first) | `paused_weather`, `field not trafficable` | same probe counterfactual |
| Scripted reference year | exit 1, `Canonical JSON does not allow values of type undefined` | `bun run farmbench run --seed 1 --driver scripted_farm_year` ×2 |
| Baseline `bun run check` | exit 1, 111 errors / 288 warnings, no fixes applied | concurrent-edit tree state, unrelated to audit |

## What works

- The 365-day year is real: 1460 phase ticks, deterministic NAV, observable `fields[].trafficable` before and after each `endPhase`, and real work-order progress/pause settlements.
- The engine-level probe gives direct, reproducible evidence that ordering changes a decision (flood case) and that 9 seed-1 ticks have stale-vs-fresh disagreement. Ordering is therefore *observable* even though it is wrong — it is not purely cosmetic.
- Fresh trafficability is exposed by `get_fields`, `get_field_status`, and `get_observation` through the dispatcher, so the agent can orient and act each phase.

## What is broken or missing for an AI agent

- **No settled evidence bundle records which trafficability vintage was consumed.** The 1460-tick run produces state hashes and NAV, but no ledger/notice/work-order field says "scheduler acted on `trafficable@tick N` while agronomy wrote `trafficable@tick N+1`". The divergence count exists only in an external probe, not in run artifacts.
- **The scripted reference driver cannot close a year.** `runner/scripted.ts#runScriptedFarmYears:782` calls `snapshot(session.run)` after scoring, and canonical encoding throws at `core/canonical.ts#encode:90` because some settled state value is `undefined`. The documented published baseline (`root README.md:5`) therefore cannot be regenerated in this tree, blocking the evidence chain that would otherwise carry same-tick metrics.
- **The observable effect is confined to work orders.** No score, NAV, or publication gate changes when producer/consumer order is corrected; without the probe an agent would see only a slightly different work-order outcome and no explicit explanation.

## Fix

1. Emit a `sameTickOrdering` section in the `--seed 1` run result / snapshot containing the divergence count and first-N examples (producer value, consumer value, tick, phase), derived from a reusable instrumented tick wrapper rather than a one-off probe.
2. Fix the scripted year's `undefined` state value at `runner/scripted.ts#runScriptedFarmYears:782` before `snapshot` (omit undefined via conditional spread at its producer), then regenerate `docs/reference/scripted-year-baseline.json` and verify with `bun run reference:check`.
3. Make producer-before-consumer a scored comparability invariant: add the stage-6 flood case to the golden/property suite so reordering fails `bun run check` rather than silently changing hashes.

## Evidence citations

`src/farmbench/runner/scripted.ts#runScriptedFarmYears:782`, `#runScriptedFarmYear:811`; `src/farmbench/engine/facade.ts#snapshot:292-330`; `src/farmbench/core/canonical.ts#encode:90`; `src/farmbench/engine/observe.ts#buildObservation:667`; probes `probe-seam.ts.out.yearReplay/.sameTickCase`, `probe-scripted.ts.out`, `bun run farmbench run --seed 1` ×2, `bun run check`; `README.md:5`, `lat.md/testing.md#Golden runs:19-23`.
