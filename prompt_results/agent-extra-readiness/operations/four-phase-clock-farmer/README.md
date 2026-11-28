# Four-phase clock — audit

Lens: a crop year advances exactly 1460 ticks in canonical system order, with every phase commit surviving day advance and multi-day sleep.

**Verdict: PASS with caveats — the 1460-tick base, 16-slot canonical order and phase-by-phase sleep commits are live and runtime-probed; the comparability assertion is opt-in and the phase count is mirrored rather than derived.** Re-verified against current `src/` this run; the stale sleep-skip premise is resolved with a fixed-seed probe.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | PASS (source-verified + runtime-probed) |
| 2. Tick base | [02-tick-base.md](02-tick-base.md) | PASS (runtime-probed) |
| 3. Phase windows | [03-phase-windows.md](03-phase-windows.md) | PASS (source-verified) |
| 4. Canonical order | [04-canonical-order.md](04-canonical-order.md) | PASS (source-verified + runtime-probed) |
| 5. Phase commit | [05-phase-commit.md](05-phase-commit.md) | PASS (source-verified + runtime-probed) |
| 6. Multi-day sleep | [06-multi-day-sleep.md](06-multi-day-sleep.md) | PASS (runtime-probed; stale premise resolved) |
| 7. Comparability | [07-comparability.md](07-comparability.md) | PARTIAL (source-verified + runtime-probed) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | PARTIAL (runtime-probed) |

[findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact symbol fixes. The legacy `probes/` scripts in this folder are historical artifacts from an earlier run; the current authoritative evidence is the runtime-probed results in the stage documents and findings above.

## Now-fixed / stale claims resolved this run

- **Resolved (FC-03):** the prompt's suspicion "multi-day sleep may skip a phase commit" is false. A fixed-seed `end_phase {wake_in_days:2}` advanced the clock from day 1/tick 0 to day 3/tick 8 — exactly eight phase steps for two days — with `sleep.simulatedDays: 2` and `reflectionsSkipped: 2`.
- **Resolved scope note (FC-04):** bun is available at `/workspace/.bun/bin/bun` (v1.4.5); fixed-seed tick/phase traces were captured this run.

## Design docs read

`README.md`; `lat.md/core-primitives.md#Calendar`; `lat.md/simulation.md#Phase clock` / `#Tick ordering` / `#Determinism` / `#Absolute day and horizons` / `#Sleep and multi-day advance`; `lat.md/architecture.md#Rulesets and comparability` / `#Run lifecycle`; `lat.md/tools.md#Observations`; `lat.md/runner-internals.md#Phase advancement module` / `#Turn transcripts` / `#Observation and result caching`; `lat.md/finance.md#Night settlement`; `lat.md/providers.md#Session loop` / `#Fidelity and perturbation`; `lat.md/tool-domains.md#Dry run` / `#Work-order tools`; `lat.md/scheduler.md`; `lat.md/spatial-internals.md#Cell addressing and hashing`; plus remaining non-test `lat.md/*.md` docs.

## Evidence convention

- **source-verified** — direct reads of cited symbols and live-caller chains in the current checkout.
- **runtime-probed** — bun v1.4.5, `seed=1`, `createRun → createSession → invokeTool`; no live model provider invoked.
- **committed-artifact** — probe outputs recorded in stage documents.
