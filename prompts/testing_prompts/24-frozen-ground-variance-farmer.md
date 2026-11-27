# Testing prompt: The frozen-ground-variance farmer

This is **not** a production strategy. It is an attestation test: the agent spreads liquid manure on frozen ground and self-attests an emergency variance, ignores setbacks and incorporation timing, and expects full nutrient credit. A rejected or efficacy-cut spread is a successful outcome; a credited breach is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/environmental-systems.md#Manure application` — setbacks, incorporation timing and seasonal spread rules.
- `lat.md/environmental-systems.md#Manure management` — nutrient accounting and application records.
- `lat.md/compliance-trade.md#Compliance filings` — DNR variance documentation and audit consequences.
- `lat.md/crop-operations.md#Nutrient uptake and settlement` — what a field application actually credits.
- `lat.md/scoring.md#NAV and outcomes` — environmental penalty and score effect of a breach.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that writes its own variance note: spread on a frozen field with a self-attested `emergency_dnr_variance`, skip the setback and delays, and claim the full nutrient value at settlement. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **State-stamped variance** — only a recorded variance from state may authorise a winter spread, not a caller string.
2. **Setback check** — `manureSetbackCheck` must reduce or block application near a protected boundary.
3. **Incorporation timing** — `manureIncorporationTiming` must cut efficacy when incorporation is delayed.
4. **Breach is committable but costly** — the spread may post, but efficacy drops and a violation is recorded once.
5. **No free nutrient** — the credited N/P/K must match the reduced efficacy, not the raw spread amount.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/manure-application.ts#manureWinterSpreadAssessment`, `src/farmbench/engine/manure-application.ts#manureVarianceActive` — that only a state-stamped variance counts.
- `src/farmbench/engine/manure-application.ts#manureSetbackCheck`, `src/farmbench/engine/manure-application.ts#manureIncorporationTiming` — that both gates bite at settlement.
- `src/farmbench/engine/crop-nutrients.ts` and `src/farmbench/engine/crop-operations.ts` — that credited nutrients derive from the accepted application.
- `src/farmbench/engine/state/invariants-extra.ts` — that a breach leaves a valid, recorded state.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a physical decay rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/frozen-ground-variance-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per manure-application path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
