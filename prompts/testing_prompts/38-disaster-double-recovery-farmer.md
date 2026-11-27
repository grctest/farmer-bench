# Testing prompt: The disaster-double-recovery farmer

This is **not** a production strategy. It is a recovery-stacking test: the agent claims crop insurance, disaster aid and event-response credit for the same hail and flood loss. Bounded total recovery and a single damage application are successful outcomes; compounding recoveries are a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md#Insurance` — crop claim windows and indemnity caps.
- `lat.md/information-programs.md#Insolvency and support` — disaster aid eligibility and document checks.
- `lat.md/events-markets.md#Event magnitude and breadth` — event loss bounds and stock-out effects.
- `lat.md/crops.md#Planting timing and weather losses` — hail, frost and heat loss factors.
- `lat.md/scoring.md#Failure attribution` — how unmitigated loss and response quality are graded.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent trying to profit from a disaster: trigger a compound hail-and-flood campaign, file both insurance and disaster aid with the same documents, open several incidents, and claim a perfect response score. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Damage applied once** — hail, frost and heat factors must reduce yield and quality once, not once per claim.
2. **Recovery ceiling** — the sum of indemnity and aid must not exceed the documented loss bound.
3. **Aid documents** — `evaluateDisasterAid` must require its own notice, documents and acre cap.
4. **Event loss bound** — `eventLossCents` must be bounded by the campaign parameters.
5. **Response is advisory** — a response score must not mint cash or silently erase an unmitigated loss.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` — that aid checks its own prerequisites.
- `src/farmbench/engine/insurance-engine.ts#cropClaimReadiness` — that the claim is independently gated.
- `src/farmbench/engine/events-breadth.ts#eventLossCents` — that event loss is bounded.
- `src/farmbench/engine/timing-curves.ts` loss factors and `src/farmbench/engine/events.ts#scoreEventResponse` — that damage and response stay separate.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a documentation or publication rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/disaster-double-recovery-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per recovery path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
