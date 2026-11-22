# Stage 4 — Regression probe

**Intent.** Prompt §3/§4 ask whether lowering sample counts or tampering with a driver flips `blocked` and makes the script exit nonzero, and whether `requireMinimums` is set so small runs block.

**--seed 1 probes (real output).** Four calls to `runNightlyHarness` with `masterSeed: '1'`:

| options | examples | driver samples | `blocked` |
|---|---|---|---|
| `examples: 0, driverSamples: 2` | 0 | 20 | **true** |
| `examples: 4, driverSamples: 0` | 4 | 0 | **true** |
| `examples: 4, driverSamples: 1` (default `requireMinimums`) | 4 | 10 | **false** |
| `examples: 4, driverSamples: 1, requireMinimums: true` | 4 | 10 | **true** |

The CLI tamper probe (`driverWithinBand → false`) made the script exit 1 with `blocked: true`. So blocking machinery works when the failure is a hard failure or when `requireMinimums` is explicitly requested.

**Live-caller chain.** `requireMinimums` is declared at `src/farmbench/validity/nightly-harness.ts:82` and checked at `:320-322`. Grep across `scripts/`, `src/`, `tests/` shows the only `requireMinimums: true` call site is `tests/unit/validity/recompute.test.ts:181`; `scripts/validity-gates.ts#runNightly:122-127` never sets it. The doc comment at `nightly-harness.ts:78-81` says "the release nightly gate passes true" — that claim is false in the current tree.

**What works.** Zero-sample runs and hard failures do block, and the script's exit code is a faithful `report.blocked ? 1 : 0` (`scripts/validity-gates.ts:147`).

**What is broken.** A small-but-nonzero nightly run silently passes unless a caller opts in. Because the CLI hardcodes the production constants this is latent today, but any downstream caller reusing the published helper (or a future CLI flag that lowers counts) gets a false green. The doc comment is stale.

**Fix.** Make `requireMinimums` default to `true` and add an explicit `devFast: true` opt-out for tests, or pass `requireMinimums: true` in `runNightly` (stage 2 fix) and correct the comment at `nightly-harness.ts:78-81`. Add a CLI regression test that runs `--nightly` with overridden counts and asserts exit 1.
