# Stage 8 — Evidence and settlement

Does a fixed-seed year plus the store harness show migration-before-read enforced?

**What works (`source-verified`/`committed-artifact`).** `openRunStore` migration/assert gating, per-step transactions, future rejection and read-only refusal are all current in `run-store.ts` and source-specified by `tests/unit/persistence/run-store.test.ts` and `tests/unit/persistence/integrity.test.ts`. The prompt's "legacy row bypasses the v5 gate" suspicion is not source-verified on the normal open/commit path.

**What is broken/missing (`source-verified`).** (a) Wrong version space in the assembled-state invariant gate (F1); (b) v10 no row-hash backfill (F2); (c) low-level helpers bypass the gate with a raw DB (F3); (d) no upper-bound re-assert at commit (F4); (e) store version not agent-observable (F5). **No `runtime-probed` claim** — `bun` unavailable here (Node 26 only), so the cited test harness was not executed in this environment.

**Fix.** F1–F5 in `findings-and-fixes.md`; re-run the harness with `bun` available.
