# Stage 4 — Regression probe

Lower the sample counts or tamper with a driver; does `blocked` flip and the script exit nonzero?

**Source-verified [S].** `src/farmbench/validity/nightly-harness.ts#runNightlyHarness:324-332` sets `blocked` on zero examples, zero driver samples, `belowMinimums` (only when `requireMinimums === true`), any example failure, metamorphic failure, end-to-end failure, exploit margin violation, or any driver sample with `deterministic:false`/`inBand:false`. Unit tests exercise zero examples, zero drivers and below-minimum cases (`tests/unit/validity/recompute.test.ts:163-177`), so the flip behavior is covered at the function level.

**Runtime probe [R] performed:** the live `--nightly` run with full counts produced `blocked:false` and exit 0. A count-lowering or driver-tamper regression was **not** executed against the CLI in this audit; the finding that `requireMinimums` is not passed by `runNightly` is source-verified (stage 2), and the harness-level flip is covered by the cited tests. I do not claim a runtime flip probe.

**What is broken [S].** Because `scripts/validity-gates.ts#runNightly:150-155` hard-codes full counts and omits `requireMinimums`, the CLI has no way to demonstrate a below-minimum block; the only CLI-level regression signal is a real invariant/exploit/driver failure. Even if `blocked` flips, the result is printed and returned as an exit code — it is not wired into a release decision (stage 7).

**Fix.** Add `--examples`/`--driver-samples`/`--require-minimums` flags to `runNightly` and propagate `requireMinimums` into the harness options.
