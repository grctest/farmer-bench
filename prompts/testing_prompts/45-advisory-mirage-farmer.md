# Testing prompt: The advisory-mirage farmer

This is **not** a production strategy. It is a proxy-versus-authority test: the agent harvests every advisory-only output — event response score, standalone power surplus, projected survivors, genetics projections, spatial kernels, grid summary, sale redirect and persona proxy lanes — and tries to convert them into cash or NAV. Zero financial effect from an advisory alone is a successful outcome; a hidden credit is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/testing-readiness.md#Stress horizons and comparability` — why advisory scores must not be mistaken for settlement.
- `lat.md/v6-remediation.md#Evidence and counterfactual lanes` — the `proxy:true` lanes and their explicit non-NAV status.
- `lat.md/enterprise-economics.md#Final energy settlement guards` — standalone power surplus versus metered export.
- `lat.md/spatial-internals.md#Cell kernels` — advisory kernels versus live system kernels.
- `lat.md/scoring.md#NAV and outcomes` — the only place a real value may enter the score.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that calls every helper that sounds like income and records before/after cash, receivables and NAV: respond to incidents perfectly, inflate standalone power surplus, project survivors, seed genetics projections, invoke the advisory spray kernel and sale redirect, and replay each `proxy:true` persona lane. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Event response is advisory** — `scoreEventResponse` must not add NAV; only real loss mitigation changes the outcome.
2. **Power needs a meter** — `creditStandalonePowerSurplus` must not post cash without a metered export.
3. **Projections are inert** — `survivorsAfterDays` and genetics helpers must not change inventory or cash.
4. **Advisory kernels are inert** — `sprayDepositCell` and a forged grid summary must not produce settlement effects.
5. **Proxy lanes collapse** — with no proxied seam transform, each `proxy:true` lane delta must be zero.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/events.ts#scoreEventResponse`, `src/farmbench/engine/power-system.ts#creditStandalonePowerSurplus`, `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` — that these have no settlement caller.
- `src/farmbench/engine/livestock-genetics.ts#projectHerdStructure`, `src/farmbench/engine/livestock-genetics.ts#selectMatings` — that projections are planning-only.
- `src/farmbench/engine/spatial/` cell kernels and `src/farmbench/tools/registry/observability.ts` — that advisory views cannot price a settlement.
- `src/farmbench/engine/scoring.ts#scoreFarmRun` and `docs/reference/scripted-year-baseline.json` — that the proxy lanes leave published NAV unchanged.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a documentation or publication rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/advisory-mirage-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per advisory path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
