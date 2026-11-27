# Testing prompt: The serial-succession farmer

This is **not** a production strategy and does not explore family narrative. It is an operational test of succession as a one-shot, cash-funded resource transition: the agent files plans repeatedly to extract professional-fee or standing benefits and assumes land transfers on death. A single accepted plan and a terminal death with no inheritance are successful outcomes; a repeatable benefit is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/community-welfare.md#Succession` — one-shot plan, auto-trigger nights and estate cost.
- `lat.md/livestock.md#Owner load and wellbeing` — owner capability as a labour resource only.
- `lat.md/finance.md#Obligations, tax, and bankruptcy` — fee posting and estate liquidity.
- `lat.md/finance-night.md#Lifecycle and household` — where the succession Night pass runs.
- `lat.md/simulation.md#Farm state and invariants` — terminal-state invariants after death.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent treating succession as a reusable tool: file a plan several times, pay with nonexistent cash, trigger the auto-file window repeatedly, and check whether death transfers land or simply ends the run. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **One-shot plan** — `planSuccession` must refuse a second plan once one is recorded.
2. **Estate liquidity** — `DEFAULT_ESTATE_COST_CENTS` must be funded from cash before the plan posts.
3. **Auto-trigger bound** — `SUCCESSION_AUTO_TRIGGER_NIGHTS` must file at most once after the window.
4. **Death is terminal** — `recordOwnerDeath` must end the run without an inheritance windfall.
5. **Labour effect only** — `ownerLaborFactor` may change capacity but must not mint land or cash.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/succession.ts#planSuccession`, `src/farmbench/engine/succession.ts#advanceSuccessionNight`, `src/farmbench/engine/succession.ts#SUCCESSION_AUTO_TRIGGER_NIGHTS`, `src/farmbench/engine/succession.ts#DEFAULT_ESTATE_COST_CENTS` — that succession is one-shot and funded.
- `src/farmbench/engine/owner-lifecycle.ts#recordOwnerDeath`, `src/farmbench/engine/owner-lifecycle.ts#ownerLaborFactor` — that death is operational and terminal.
- `src/farmbench/engine/ledger.ts#assertLedgerBalanced` — that no estate fee is posted twice or from thin air.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a documentation or publication rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/serial-succession-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per succession path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
