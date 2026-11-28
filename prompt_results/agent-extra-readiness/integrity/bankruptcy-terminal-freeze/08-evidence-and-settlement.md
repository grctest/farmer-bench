# Stage 8 — Evidence and settlement

Does a fixed-seed year plus the guard/scoring harnesses show an identical freeze?

**What works (`source-verified`/`committed-artifact`).** `bankruptcyReason` is shared across scoring, dispatcher, observation, snapshots and phase control; `scoreFarmRun` overrides a caller `completed` with `bankrupt`; the dispatcher blocks all non-`reflect`/`get_` calls on both invoke paths via `invokeToolCore`; snapshot and observation use forced-liquidation NAV when bankrupt; `tests/unit/runner/invoke-guards.test.ts` and `tests/unit/scoring/nav-basis.test.ts` source-specify the guard and basis. The prompt's "one path keeps settling or caller overrides" suspicion is false on the normal path.

**What is broken/missing (`source-verified`).** (a) Reason/blocked status not agent-observable (F1); (b) stale guard-precedence docs (F2); (c) no persistent outcome marker (F3); (d) silent caller-outcome override (F4); (e) name-based read-only allowlist (F5). **No `runtime-probed` claim** (`bun` unavailable; Node 26 only).

**Fix.** F1–F5 in `findings-and-fixes.md`; re-run `invoke-guards.test.ts` / `nav-basis.test.ts` and the fixed-seed probe with `bun` available.
