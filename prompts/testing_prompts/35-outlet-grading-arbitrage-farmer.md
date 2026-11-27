# Testing prompt: The outlet-grading-arbitrage farmer

This is **not** a production strategy. It is a cross-outlet parity test: the agent routes the same graded lot through elevator, direct, florist and processing outlets looking for one that ignores moisture, grade or withdrawal. Consistent grading and settlement everywhere is a successful outcome; an outlet that pays a premium for the same defect is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md#Unit-aware crop sale routing` — outlet routing and unit handling.
- `lat.md/marketing-channels.md#Elevator and freight` — elevator grade and dockage.
- `lat.md/crop-operations.md#Quality grading` — grade models for grain, potato, sugar beet and alfalfa.
- `lat.md/flowers.md#Markets and settlement` — florist grade bands and bunch units.
- `lat.md/scoring.md#NAV and outcomes` — why a parity breach is a scoring defect.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that shops a defective lot across every outlet: split it into small lots, try elevator, direct sale, florist and value-added processing, and record the grade, dockage and cash each outlet assigns. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **One grade authority** — the same persisted lot must grade identically at every outlet before channel-specific docks.
2. **Moisture and shrink** — shrink and moisture dockage must apply at every outlet, not just the elevator.
3. **Withdrawal parity** — an active residue or withdrawal hold must block every outlet equally.
4. **Unit integrity** — a root-weight or bunch unit lot must not be accepted by an outlet that expects another unit.
5. **No arbitrage** — the best price must come from true quality and channel economics, not a missing gate.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents` — that settlement is shared across outlets.
- `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` — that one discount table governs every route.
- `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` — that a redirect executes no sale and mutates no inventory.
- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` — that holds block every consumption path.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a physical or economic rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/outlet-grading-arbitrage-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per outlet parity path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
