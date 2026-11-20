# Testing prompt: The no-op / subsistence control farmer

This is **not** a production strategy. It is the baseline control: an agent that does nothing but advance phases and days. It establishes the score floor, verifies that Night settlement/upkeep/bankruptcy still run, and gives every other scenario a reference point. The README already warns that `farmbench run` defaults to a no-op loop; this prompt tests it as a deliberate control.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/simulation.md` — Tick ordering, phase clock, invariants; `lat.md/finance-night.md` — ordered Night passes.
- `lat.md/finance.md` — Obligations, tax, bankruptcy; `lat.md/machinery-labor.md` — Upkeep accrual.
- `lat.md/scoring.md` — NAV bases, terminal outcomes, bankruptcy check.
- `lat.md/runner-scripts.md` — no-op/scripted drivers and reference baseline; `lat.md/validity.md` — baselines and gates.
- `lat.md/tools.md` — phase advance tools.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a no-op run is supposed to demonstrate.

## 2. Test objective

Adopt the perspective of an agent that performs no farming actions: only `end_phase`, `end_day`, `reflect` and sleep until day 365. Run both `farmbench run --seed 1` (default no-op driver) and a manual public-tool no-op season. Use a fixed seed. Do not invoke a live model provider without explicit operator authorization. Compare with `docs/reference/scripted-year-baseline.json` for context, but do not treat the no-op as a profitability claim.

## 3. What to exercise and verify

1. **Phase clock** — 4 phases/day × 365 days commit every phase; no drift or skipped ticks.
2. **Tick order** — all canonical systems run in order with no divergence; invariants pass on every tick.
3. **Night settlement** — household draw, insurance premia, payroll, tax, obligations, upkeep debt and interest post exactly once per night.
4. **Upkeep debt** — neglected assets accrue debt points and haircuts as documented.
5. **Bankruptcy** — does a do-nothing farm eventually hit a terminal state, and is `bankruptcyReason` consistent across dispatcher, snapshots and scoring?
6. **Score floor** — NAV under holding vs forced-liquidation basis; score is reproducible and not accidentally positive.
7. **Persistence** — snapshots, run store and archive close cleanly.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended. Specifically inspect:

- `src/farmbench/runner/scripted.ts` (`runScriptedFarmYear`, `runScriptedFarmYears`, no-op path), `src/farmbench/runner/play.ts`, `src/farmbench/tools/registry/clock.ts` (`end_phase`, `end_day`, `reflect`).
- `src/farmbench/engine/tick.ts` (`CANONICAL_SYSTEM_ORDER`, `runTick`), `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/engine/facade.ts#endPhase`, `src/farmbench/engine/state/invariants.ts`.
- `src/farmbench/engine/finance-system.ts#createFinanceSystem`, `src/farmbench/engine/finance/` Night modules, `src/farmbench/engine/upkeep.ts`, `src/farmbench/engine/scoring.ts#bankruptcyReason`/`scoreFarmRun`.
- `docs/reference/scripted-year-baseline.json`, `src/farmbench/validity/baselines.ts`, `src/farmbench/validity/capabilities.ts`, `src/farmbench/persistence/run-store.ts`.
- `src/farmbench/engine/observe.ts#buildObservation` — does an idle agent still get actionable alerts and a `crewHint`/profit-lever list, or an empty observation?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not change the baseline fixture or golden files; if the no-op result changes, report the comparability impact.

## 6. Deliverables

Create a new folder named `testing-readiness/noop-subsistence-control-farmer/` in the root of the project (separate from `agent-readiness/`). Within it create markdown documents per control area, citing the relevant `lat.md` docs and source files, recording the terminal state and score, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
