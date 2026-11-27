# Prompt: The stale-observation farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: the agent can distinguish fresh from stale readings before acting**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md#Information dating` — how information artifacts carry dates and freshness.
- `lat.md/crops.md#Precision imagery and decision support` — how imagery readings are dated and used.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what freshness-aware readings are supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Buy imagery, then read the observation and confirm that a reading is flagged stale only after its valid date, and that any enabling tool needed to refresh it or apply a prescription is named. Compare the observation's freshness language against `infoNotExpired` and the sensor noise model. The audit is not about whether the farm is broadly profitable; it is about whether staleness detection is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Tool exposure** — are the imagery order and prescription tools registered, routed and callable from a fixed-seed run?
2. **Date arithmetic** — trace `infoNotExpired` and `offsetInfoDays` to see how validity is computed.
3. **Reading validity** — confirm an imagery order's `validUntilDay` is derived from its ordered date and revisit band.
4. **Stale alert timing** — confirm `imageryAlerts` fires only after expiry, not before or only at expiry.
5. **Enabling tool** — confirm a stale or unusable reading names the tool that can refresh or apply it.
6. **Sensor noise** — confirm `sensorNoiseMultiplier` reaches an installed sensor and affects the reading's confidence.
7. **Action** — can the agent refresh or apply a fresh reading through a real tool and settle it?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that freshness is distinguishable, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** imagery alerts may fire only after expiry rather than before, and may name no enabling tool, so the agent learns a reading is stale too late and cannot tell how to refresh it; the noise model may also be published without a live sensor caller. Specifically verify:

- `src/farmbench/engine/info-state.ts#infoNotExpired` and `#offsetInfoDays` — find their live callers and check the comparison boundary.
- `src/farmbench/engine/imagery.ts#imageryAlerts` — confirm the filter fires only when `now > validUntilDay` and whether the message names an enabling tool.
- `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` — confirm a live installed-sensor caller and that confidence reflects noise.
- For every helper the docs name, find its live caller: a published function with no live caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where freshness detection directly changes them. The lens is whether staleness signaling is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/observability/stale-observation-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
