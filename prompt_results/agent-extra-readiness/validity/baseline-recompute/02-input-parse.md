# Stage 2 — Input parse

The gate input must treat supplied NAV and finalHash as claims to verify, never as authorities.

**What works [S].** `src/farmbench/validity/baselines.ts#parseBaselineGateInput:147-203` rejects non-objects, a missing `baselines` array, a missing/non-object `survivalistNavBySeed`, rows with a `driverId` outside `'null'|'cash_out'`, empty or non-string `seed`, non-finite `navCents`, non-string `finalHash`/`outcome`, and non-finite heuristic NAVs. It returns a fresh object and never mutates the input. `scripts/validity-gates.ts#runCollection:332-353` routes `--baseline committed` to the sentinel and any other path through this parser; a parse failure returns exit 1.

**What is broken [S].** Validation is shape-only. Any non-empty seed string is accepted (`:181-183`), and there is no check against a committed seed list, engine version, catalog hash or 365-day horizon. `evaluateBaselineReleaseGate:210-237` — the shorter, non-strict helper — reads `baseline.navCents` and `input.survivalistNavBySeed` directly and decides beatability without any rerun (`:221-229`). It is exported from the module and called by the strict gate (`:276-279`) and by tests only; a third-party internal caller choosing that name would silently trust fabricated numbers.

**Runtime probe [R].** `bun run validity:gates -- --collect --baseline committed` accepted the committed sentinel as parseable and reached the recompute gate; `evaluateRecomputedBaselineReleaseGate` on a row with `navCents: 1`, `finalHash: 'made-up'` failed with `null:1 evidence mismatch (supplied nav=1 hash=made-up; recomputed nav=12083605 hash=26d5020f…)`. Parsing therefore does not confer trust, which is correct — but it also does not pin provenance.

**Fix.** Add a committed-manifest check inside `parseBaselineGateInput` (seed ∈ manifest, `days === 365`, engine/catalog hash fields required), and make `evaluateBaselineReleaseGate` module-private (rename `assumeVerifiedBaselineReleaseGate`) so the recomputing function is the only release-facing path.
