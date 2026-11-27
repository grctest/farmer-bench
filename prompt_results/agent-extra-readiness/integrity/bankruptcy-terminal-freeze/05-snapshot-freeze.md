# Stage 5 — Snapshot freeze

**Design claim.** A persisted terminal snapshot must carry the same frozen outcome as the live run.

**Source-verified chain.**
- `engine/facade.ts#navSnapshot` (`:372-383`) uses `navBasis = isBankrupt(run.state) ? 'forced' : 'holding'` (`:375`) and `navCents = forcedLiquidationNav(run.state)` when bankrupt (`:379`), caching per state identity. `snapshot(run)` (`:385-393`) returns `{clock, stateHash, navCents, navBasis}`.
- `engine/observe.ts:2467` uses the same `isBankrupt` → `terminalNavCents(state, 'bankrupt'|'completed')` rule for `Observation.finance.navCents`.
- Persisted score: `run-store.ts#scoreRunAtStop` calls `scoreFarmRun(openingState, terminalState, outcome)` at `:429`, and `scoreFarmRun` overrides a caller outcome to `bankrupt` when `bankruptcyReason(terminalState) !== null` (`scoring.ts:974-977`), so the stored score's basis/outcome match the live run.
- `tests/unit/scoring/nav-basis.test.ts:57-69` asserts `snapshot(...).navCents === scoreFarmRun(terminal, terminal, 'bankrupt').terminal.total` and `navBasis === 'forced'`.

**What works.** All three surfaces (live `navSnapshot`, observation, persisted score) consult `isBankrupt`/`bankruptcyReason` and produce the forced basis; there is no independent outcome field that could disagree.

**What is broken/missing.** The persisted `state_snapshot` row itself stores `state_json + state_hash` but no explicit terminal/outcome marker (`migrations.ts:23-30,117-124`). "Snapshot freeze" is therefore expressed through the derived score and NAV basis, not through a stored `bankrupt` flag; a tool reading only the snapshot JSON would need to recompute `bankruptcyReason`. No runtime probe run.

**Fix.** Persist `outcome`/`terminalReason` with the score row (already implied by `score_json`) and expose it in `readRun`, or add a `terminalReason` field to `RunNavSnapshot`.

**Evidence class:** source-verified. No runtime probe run.
