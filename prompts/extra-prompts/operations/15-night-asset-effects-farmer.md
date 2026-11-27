# Prompt: The night-asset-effects farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: powered, serviced automation assets apply their night effect and wear once per night**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scheduler.md#Capital automation` — automation assets bought with capital and their profiles.
- `lat.md/scheduler.md#Standing night automations` — effects applied on each Night pass.
- `lat.md/land-water.md#Farm utilities` — power and utility prerequisites for running assets.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what once-per-night, power- and service-gated automation effects are supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys automation assets, keeps power on and service current, advances nights and watches asset condition and wear. It then cuts power and lets service lapse to see whether effects stop and wear stays single-charged. The audit is not about whether the farm is broadly profitable; it is about whether power- and service-gated night effects and wear are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see automation profiles, power status and service state before each night?
2. **Asset profiles** — does `AUTOMATION_ASSET_PROFILES` define each asset's effect rule and wear/maintenance cost?
3. **Power gate** — does `powerAvailable` gate the night effect for powered assets only?
4. **Service gate** — does `serviceAutomationAsset` keep an asset serviced and eligible for its effect?
5. **Use** — does `useAutomationAsset` record use and charge wear once per night?
6. **Night effect** — does `applyAutomationEffect` apply the effect exactly once per night?
7. **Negative probe** — cut power or let service lapse; does the effect stop and wear avoid double-charge?
8. **Evidence and settlement** — does a fixed-seed 365-day year show one effect and one wear charge per night in settled state?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** unpowered or under-serviced assets still apply their night effect, or wear is charged twice per night, so automation capital is cosmetic or punitive. Specifically verify:

- `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` — find its live caller chain; is the effect applied exactly once per night?
- `src/farmbench/engine/automation-assets.ts#AUTOMATION_ASSET_PROFILES` — do live profiles govern effect and wear rates?
- `src/farmbench/engine/automation-assets.ts#useAutomationAsset` — does use charge wear once, not per call?
- `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` — does service restore eligibility without double-charging?
- `src/farmbench/engine/power-system.ts#powerAvailable` — is power actually required for the night effect?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- automation-asset state and the night-pass log — do power status, service state and the single wear charge surface to the agent each night?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient, market or unrelated utility tech trees except where automation power/service directly changes them. The lens is whether once-per-night, power- and service-gated effects and wear are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/operations/night-asset-effects-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
