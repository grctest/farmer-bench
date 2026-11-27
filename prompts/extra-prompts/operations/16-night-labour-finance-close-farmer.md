# Prompt: The night-labour-finance-close farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: Night labour, delegation and finance passes run in the fixed order and fail closed on unreviewed critical work**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/finance-night.md#Insurance and payroll` — the insurance and payroll Night pass.
- `lat.md/finance.md#Night settlement` — the fixed nightly settlement order.
- `lat.md/community-welfare.md#Owner work capacity` — owner work capacity and unreviewed critical work.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what ordered night passes and fail-closed review are supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent delegates critical work, advances nights, reviews delegations, and watches payroll and scoring settle. It leaves critical work unreviewed and tries to reorder passes to see whether payroll and scoring silently change. The audit is not about whether the farm is broadly profitable; it is about whether night-pass ordering and fail-closed review are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see the night-pass order, delegation review state and payroll inputs?
2. **Delegation night** — does `advanceDelegationNight` flag unreviewed critical work and fail closed?
3. **Performance night** — does `advanceWorkerPerformanceNight` run in its fixed position after delegation?
4. **Finance close** — does `createFinanceSystem` settle only after the labour and delegation passes?
5. **Payroll** — does `settleWorkerPay` consume reviewed delegation outputs, not unreviewed ones?
6. **Fail-closed probe** — inject unreviewed critical delegation; does payroll/scoring block rather than silently change?
7. **Reorder probe** — swap the pass order; does payroll or scoring change incorrectly?
8. **Evidence and settlement** — does a fixed-seed 365-day year show ordered passes and fail-closed review in the settled ledger and score?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a subsystem reorder or unreviewed critical delegation silently changes payroll and scoring, because the night-pass order is not enforced or review is advisory. Specifically verify:

- `src/farmbench/engine/delegation.ts#advanceDelegationNight` — find its live caller chain; does it fail closed on unreviewed critical work?
- `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight` — is it invoked in the fixed order before finance close?
- `src/farmbench/engine/finance-system.ts#createFinanceSystem` — does settlement consume only reviewed labour/delegation outputs?
- `src/farmbench/engine/labor.ts#settleWorkerPay` — is pay computed from reviewed state and once per night?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- delegation-review status and the night settlement/score report — do unreviewed critical items and the pass order surface so the agent can see why payroll or scoring was blocked?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit marketing or unrelated compliance tech trees except where night close ordering directly changes them. The lens is whether fixed-order night passes and fail-closed review are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/operations/night-labour-finance-close-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
