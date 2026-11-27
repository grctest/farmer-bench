# 3. Phase windows — boundaries and budget enforcement

**Verdict: PARTIAL**

## Evidence

- `src/farmbench/engine/clock.ts:20-49` — `PHASE_WINDOWS` with morning 5, afternoon 4, evening 4, night 0 rounds.
- `src/farmbench/runner/dispatcher.ts:922-937` — round budget enforced per phase; `dispatcher.ts:1064-1084` — night mutation gate.
- `src/farmbench/engine/clock.ts:133-141` — `phaseWindow` exposes the window as metadata.

## What works

- Round budgets and phase gating are enforced at the dispatcher; `MAX_REFLECTION_ROUNDS = 3` gives 16 rounds/day (`clock.ts:51-58`).

## What is broken or missing for an AI agent

- The hour windows are descriptive metadata; ticks advance by one per `advancePhase`, not by wall-clock hours (FC-02 covers the mirrored count).

## Fix

- Document that hour windows are round-budget labels, not tick arithmetic.

