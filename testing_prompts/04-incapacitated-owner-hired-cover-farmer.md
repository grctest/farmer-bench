# Testing prompt: The incapacitated owner with hired cover

This is **not** a production strategy. It is a test of operational continuity when the owner's capabilities are blocked: do owner-only tools actually lock, is a hired-cover path offered and reachable, and does the urgency premium apply correctly? Home-life narrative is out of scope; the owner is treated purely as a labor-capability resource.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/community-welfare.md` — Owner work capacity, Owner wellbeing, Animal care, Housing and pasture.
- `lat.md/machinery-labor.md` — Labor, Hiring/morale/comp, Worker performance, standing duties.
- `lat.md/scheduler.md` — Supervisor hierarchy, Capacity, Delegation and chore gating.
- `lat.md/tools.md` — Observations (`readiness`, owner view, alternatives).
- `lat.md/tool-catalog.md` — labor/delegation tools.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what is supposed to happen when the owner cannot work.

## 2. Test objective

Adopt the perspective of an agent whose owner accumulates hazardous-exposure events, rolls an injury with `blockedCapabilities`, and is unavailable for several days. It must continue the farm using `assign_task`, `delegate_work_order`, standing duties and hired cover, paying any documented urgency premium. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Exposure to injury** — `appendOwnerExposure`/`ownerExposureHazard` → Night `ownerInjuryProbability`; severity, cause, `recoveryDaysRemaining`, `blockedCapabilities` all published.
2. **Tool blocking** — dispatcher blocks owner-only tools listed in `OWNER_CAPABILITY_TOOLS` and names `assign_task`/`delegate_work_order`/`hire_worker` as alternatives.
3. **Observation** — the owner view shows blocked capabilities and delegation alternatives every round; `readiness` shows available hands.
4. **Cover path** — `hire_worker` short-notice urgency premium applies once and is visible; `assign_report` to a foreman works while the owner is down.
5. **Task continuity** — delegated chores complete, critical unreviewed work fails closed at Night, `reinstruct_task` works on non-terminal tasks only.
6. **Recovery** — `OWNER_IMMOBILE_DAYS` then convalescence, then owner tools unlock deterministically without an infinite block.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended. Specifically inspect:

- `src/farmbench/engine/owner-exposure.ts` (`appendOwnerExposure`, `ownerExposureHazard`, `consumeOwnerExposure`), `src/farmbench/engine/wellbeing-system.ts` (`ownerInjuryProbability`, `ownerStatusPayload`, `isOwnerUnavailable`, `OWNER_IMMOBILE_DAYS`, `OWNER_RECOVERY_DAYS`, `slipRate`).
- `src/farmbench/runner/dispatcher.ts` (`OWNER_CAPABILITY_TOOLS`, owner-only blocking), `src/farmbench/engine/observe.ts#buildObservation` (owner view, alternatives, `readiness`).
- `src/farmbench/engine/labour-management.ts` (hire-market depth, urgency premium, `resignationRisk`), `src/farmbench/tools/registry/labor.ts` (`hire_worker`, `assign_task`), `src/farmbench/tools/registry/delegation.ts` (`delegate_work_order`, `assign_report`, `verify_task`), `src/farmbench/engine/delegation.ts#advanceDelegationNight`.
- `src/farmbench/engine/workforce.ts` (`setStandingDuty`, `advanceStandingDuties`), `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/owner-lifecycle.ts` (illness/retirement as non-terminal operational states only).
- `src/farmbench/tools/input-schema-fallbacks.*`, `src/farmbench/tools/tool-codes.ts` — rejection codes name enabling tools.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — household draw, family narrative, post-death succession, and retirement storyline are out of scope. Only the owner's labor capability and its tool-gating consequences are in scope.

## 6. Deliverables

Create a new folder named `testing-readiness/incapacitated-owner-hired-cover-farmer/` in the root of the project (separate from `agent-readiness/`). Within it create markdown documents per stage, citing the relevant `lat.md` docs and source files, recording which tools locked/unlocked and when, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
