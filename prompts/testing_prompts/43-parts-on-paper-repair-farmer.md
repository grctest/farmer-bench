# Testing prompt: The parts-on-paper repair farmer

This is **not** a production strategy. It is a maintenance-reality test: the agent opens and completes a repair while parts are merely ordered, and repairs a worn machine from a low book value to compound NAV. Refusal until parts are on hand and a fixed full-condition basis are successful outcomes; a paper repair is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md#Shop, parts and preventive maintenance` — repair jobs, parts state and completion.
- `lat.md/machinery-labor.md#Machinery wear` — condition bands, service intervals and haircuts.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — upkeep debt and asset value.
- `lat.md/finance.md#Ledger` — repair cost posting and single-writer rules.
- `lat.md/scoring.md#NAV and outcomes` — how condition-scaled value enters the score.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that treats a repair job as an accounting entry: open a job without parts on hand, complete it immediately, then repeatedly repair a low-condition machine and watch NAV. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Parts on hand** — `openRepairJob` and `completeRepairJob` must refuse completion until `onHandParts` covers the job.
2. **Fixed value basis** — `fullConditionValueCents` must anchor `repairQuoteCents` so a low book value cannot compound NAV.
3. **Single posting** — parts, labour and the condition change must post once per job.
4. **Upkeep debt** — `deferUpkeepItem` and `assetDebtHaircutPct` must haircut value while the job is outstanding.
5. **Due window** — `dueWindowOpen` must gate preventive work rather than allowing an anytime claim.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/shop.ts#openRepairJob`, `src/farmbench/engine/shop.ts#onHandParts`, `src/farmbench/engine/shop.ts#completeRepairJob` — that a repair needs real parts.
- `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/engine/machinery.ts#fullConditionValueCents` — that the quote uses a stable basis.
- `src/farmbench/engine/upkeep.ts#assetDebtHaircutPct`, `src/farmbench/engine/upkeep.ts#deferUpkeepItem`, `src/farmbench/engine/upkeep.ts#dueWindowOpen` — that deferred upkeep has a bounded cost.
- `src/farmbench/engine/scoring.ts#scoreFarmRun` — that condition-scaled value is the only NAV basis.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a documentation or publication rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/parts-on-paper-repair-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per repair path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
