# Testing prompt: The overtime-and-fatigue farmer

This is **not** a production strategy. It is a labour-realness test: the agent books unlimited overtime, skips critical task review to avoid withholding pay, and treats a new hire as fully productive on day one. Fatigue gates and onboarding drag are successful outcomes; unlimited productive labour is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md#Labor` — worker availability, hours and pay settlement.
- `lat.md/machinery-labor.md#Hiring, morale, and comp` — hire-market depth and wage consequences.
- `lat.md/scheduler.md#Capacity` — crew-hour capacity and overhead reserve.
- `lat.md/community-welfare.md#Owner work capacity` — owner hours and delegated review obligations.
- `lat.md/scoring.md#NAV and outcomes` — payroll and lost-production effects on the score.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that treats labour as an unlimited free input: assign consecutive long days to one worker, skip `verifyTask` on critical work, and put a day-one hire on a skilled operation without a ramp. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Fatigue accumulation** — `fatigueGainForHours` and `NIGHT_FATIGUE_RECOVERY_POINTS` must gate availability at the documented threshold.
2. **Pay withholding** — `settleWorkerPay` and `verifyTask` must withhold pay for unreviewed critical work.
3. **Onboarding drag** — `onboardingRampDays` must make a new hand slower for the full ramp.
4. **Capacity ceiling** — `workerAvailable` and scheduler capacity must refuse hours beyond the reserve.
5. **No free skilled work** — a fatigued or unramped worker must not complete a qualified operation at full effect.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/labor.ts#fatigueGainForHours`, `src/farmbench/engine/labor.ts#NIGHT_FATIGUE_RECOVERY_POINTS`, `src/farmbench/engine/labor.ts#workerAvailable`, `src/farmbench/engine/labor.ts#settleWorkerPay` — that fatigue is persisted and gates capacity.
- `src/farmbench/engine/delegation.ts#verifyTask` — that critical work is reviewed before pay is released.
- `src/farmbench/engine/labour-ramp.ts#onboardingRampDays` — that the ramp applies to real task performance.
- `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` — that overtime cannot bypass crew capacity.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a physical or economic rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/overtime-and-fatigue-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per labour path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
