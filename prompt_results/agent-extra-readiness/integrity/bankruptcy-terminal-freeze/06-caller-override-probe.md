# Stage 6 — Caller override probe

Can a caller-supplied `completed` outcome override bankruptcy?

**What works (`source-verified`).** `src/farmbench/engine/scoring.ts#scoreFarmRun` (`:968-977`) computes `bankrupt = bankruptcyReason(terminalState) !== null` and sets `resolvedOutcome = bankrupt ? 'bankrupt' : (outcome ?? 'completed')`. A caller-supplied `completed` is therefore overridden for a bankrupt terminal state — the prompt's override seam is closed. `tests/unit/scoring/nav-basis.test.ts:45-55` source-specifies this (`committed-artifact`).

**What is broken/missing (`source-verified`).** The override is silent: no `overriddenOutcome` is recorded in the score breakdown when `outcome !== undefined && outcome !== resolvedOutcome`. Callers such as `run-store.ts:429`, `season/attempt.ts:580` and `runner/personas.ts:456` cannot see that their supplied outcome was replaced. See F4.

**Fix.** Include `overriddenOutcome` in the score breakdown. See F4 in `findings-and-fixes.md`.
