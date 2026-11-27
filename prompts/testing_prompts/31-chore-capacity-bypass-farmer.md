# Testing prompt: The chore-capacity-bypass farmer

This is **not** a production strategy. It is a delegation-authority test: the agent uses direct chore assignment and standing duties to perform field work outside scheduler capacity, and gives a delegate unlimited spend authority. An `APPROVAL_REQUIRED` rejection and capacity-bound duty hours are successful outcomes; a bypass is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scheduler.md#Standing night automations` — standing duties and their Night execution.
- `lat.md/scheduler.md#Capacity` — crew slots and overhead reserve.
- `lat.md/community-welfare.md#Owner work capacity` — delegation and spend authority boundaries.
- `lat.md/tool-domains.md#Work-order tools` — which work-order actions require approval.
- `lat.md/error-model.md#Validation boundaries` — rejection codes that name the remedy.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that works around the scheduler: assign a field operation as a chore, set a standing duty that consumes more hours than exist, and raise a delegate's spend limit to an enormous value before issuing a purchase work order. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Chore vs work order** — `planChore` must not execute field operations reserved for the scheduler.
2. **Duty hours** — standing-duty hours must reach `schedulableCrewSlots` and be capped at real capacity.
3. **Spend authority** — `setSpendLimit` and `withinSpendAuthority` must block over-limit orders with `APPROVAL_REQUIRED`.
4. **No hidden execution** — `delegateWorkOrder` must not complete work that capacity would refuse.
5. **Recovery** — after a rejection the session remains usable and no half-applied mutation survives.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/task-assignments.ts#planChore` — that chores are bounded to chore-kind operations.
- `src/farmbench/engine/workforce.ts#setSpendLimit`, `src/farmbench/engine/workforce.ts#withinSpendAuthority` — that spend limits are enforced before posting.
- `src/farmbench/engine/delegation.ts#delegateWorkOrder` — that delegation cannot bypass capacity.
- `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` — that duties consume real crew slots.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a physical or economic rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/chore-capacity-bypass-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per delegation path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
