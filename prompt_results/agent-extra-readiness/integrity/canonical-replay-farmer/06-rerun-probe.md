# Stage 6 — Re-run probe

**Design claim.** Running the same fixed seed twice should produce byte-identical hashes, frames and manifests.

**Source-verified determinism machinery (no runtime execution claimed).**
- `core/canonical.ts#canonicalHash` (`:37-45`) is pure over state bytes with a versioned domain prefix and strict serialization (`:63-163`); key order is UTF-16 (`:165-181`), so locale/insertion order cannot change a digest.
- `core/rng.ts` draws are stateless functions of seed, stream, day, phase and index (`lat.md/core-primitives.md:53`), and `core/money.ts`/`numerics.ts` use bigint/half-even math to avoid drift.
- `engine/nightly-harness.ts:188` compares `stateHash(firstRun.state) !== stateHash(secondRun.state)` and `:206` checks `snapshot(firstRun).stateHash === stateHash(firstRun.state)`; this is the in-repo deterministic re-run assertion.
- `README.md:3-5` publishes `docs/reference/scripted-year-baseline.json` with `bun run reference:check` re-verifying NAVs, lot counts, profitability flags and hashes; fixed seeds 1-3 are the reference result.
- `tests/unit/persistence/integrity.test.ts:185-241` and `run-store.test.ts:319` source-specify hash reproducibility across reopen.

**What works (as a source claim).** Every input to the hash is seeded or state-derived; no wall-clock value enters a scored hash (`provenance-integrity.md:7`, `run-manifest.ts:63` createdAt excluded from verification).

**What is broken/missing.** **No runtime probe was executed** — the `bun` runtime is not installed in the audit shell, so this audit did not actually run `--seed 1` twice, compare hashes, or execute `bun test`. Any statement about observed equality would be unverified. The persona also has no tool to perform the comparison in-session (Stage 1).

**Fix.** Run `bun run farmbench run --driver scripted_farm_year --seed 1` twice and `bun run reference:check` in an environment with Bun, then record the observed hashes; add `get_state_integrity` to let the agent compare in-session.

**Evidence class:** source-verified only. No runtime probe run (explicitly).
