# Stage 8 — Evidence and settlement

**Design claim.** A fixed-seed `--seed 1` year plus the guard/scoring harnesses should show the freeze holding identically across snapshot, dispatcher and scoring.

**Source-verified settlement summary.**
- `bankruptcyReason` (`scoring.ts:1422-1440`) is the single terminal authority; `isBankrupt` (`:766`) delegates to it.
- Scoring overrides caller `completed` (`:974-977`) and selects forced basis (`:995-996`); `tests/unit/scoring/nav-basis.test.ts:45-55` source-specifies this.
- Dispatcher blocks every non-`reflect`/`get_` call after termination (`dispatcher.ts:1143-1153`, `invoke-guards.ts:27-29`); both `invokeTool` and `invokeDirectTool` use `invokeToolCore`; `tests/unit/runner/invoke-guards.test.ts:8-15` source-specifies the predicate.
- Snapshot/observation use the forced basis via `isBankrupt` (`facade.ts:375-379`, `observe.ts:2467`); `tests/unit/scoring/nav-basis.test.ts:57-77` source-specifies snapshot and observation equality.
- Persisted score calls the same `scoreFarmRun` (`run-store.ts:429`).
- Phase advance stops on `isBankrupt` (`facade.ts:311`, `phase-advance.ts:300`).

**What works (source-verified).** Enforcement is live and consistent across scoring, dispatcher, snapshot, observation and phase control; the suspected partial-freeze/override seams are not present.

**What is broken/missing for an agent.**
1. No bankruptcy reason or blocked-call status in `Observation`, `get_credit_status` or `get_lender_status` (Stage 1/7).
2. Guard-precedence documentation is stale — both invoke paths now share `invokeToolCore` (Stage 4).
3. Snapshot rows carry no explicit terminal/outcome flag (Stage 5); override is silent (Stage 6).
4. **Probe blocker:** `bun` unavailable; no `--seed 1` dispatcher probe or `bun test` execution was performed, so no runtime freeze observation is claimed.

**Settlement verdict.** Freeze is live and internally consistent in source; agent observability and doc precision are the remaining gaps. See [findings-and-fixes.md](findings-and-fixes.md).

**Evidence class:** source-verified. No runtime probe run.
