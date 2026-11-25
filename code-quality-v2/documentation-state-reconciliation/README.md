# Documentation-state reconciliation — v2 audit index

Analysis-only, read-only audit of FarmBench's human-facing documentation against the **current** source and shipped artifacts. No repository file outside this folder was created, edited, renamed, or deleted. Every "fix" below is proposed text with evidence for a later, separately authorized implementation pass.

This is an original, source-verified re-audit. The earlier `code-quality/documentation-state-reconciliation/` folder was consulted only as a light cross-check; several of its findings are now fixed in the tree, and new drift has appeared since it was written.

## Scope and method

- Read in full: `README.md`; all 61 non-test `lat.md/*.md` docs (with focus on `lat.md/lat.md`, `cli-and-operations.md`, `cli-commands.md`, `validity.md`, `validity-evidence.md`, `scoring.md`, `remediation-state.md`, `code-quality-improvements.md`, `testing-readiness.md`, `agent-readiness.md`, `navigation.md`).
- Excluded per the prompt: `lat.md/tests/**`, `lat.md/.cache/**`, `plans/**`, `deferred/**`, generated instruction files, and all audit-output folders.
- Verified against entry points, not other prose: `src/farmbench/cli.ts`, `cli/commands/{run,play,leaderboard,report,verify-run}.ts`, `runner/play.ts`, `runner/results.ts`, `runner/rankability.ts`, `validity/gates.ts`, `validity/methodology.ts`, `engine/facade.ts`, `engine/tick.ts`, `season/cli.ts`, `scripts/check-reference-year.ts`, `scripts/check-golden-updates.ts`, `package.json`, `.opencode/plugins/lat.ts`, and `docs/reference/scripted-year-baseline.json`.
- Fixed seed `1` (plus committed seeds `2`/`3`). No live model provider was invoked.
- Because the workspace is a flaky 9p mount (intermittent `EIO` on reads), read-only validation commands were executed against a byte-for-byte local snapshot under `/var/tmp/docstate-fb` populated from the tracked files plus `node_modules`; the repository itself was never modified to make a check pass.

## Verdict

Command surface, no-op/scripted driver split, settings/logging, replay/verify commands, methodology checks, phase clock, and the reference-year gate are accurately documented and work at seed 1. Three material drifts remain:

1. Published profit figures in `README.md`, `lat.md/validity-evidence.md`, and `lat.md/agent-readiness.md` no longer match `docs/reference/scripted-year-baseline.json`.
2. The gate set is documented as V1–V9 in three docs, while `ValidityGateId` / `GATE_NAMES` now include V10.
3. The README presents the golden-update checker as an enforced pull-request gate, but it is not wired into `package.json#check` or any repository CI.

`lat check` cannot produce diagnostics (`lat` CLI absent); manual structural and link scans pass. `bun run check` passes all non-test gates but the test stage has a reproducible failure and cannot complete in this environment.

## Document index

| Step | Document | Result |
|---|---|---|
| 1. Claim inventory | [step-1-claim-inventory.md](step-1-claim-inventory.md) | 55 behavioral/readiness claims extracted. |
| 2. Evidence check | [step-2-evidence-check.md](step-2-evidence-check.md) | Status checklist: 42 implemented, 4 partial, 8 stale/planned, 1 out-of-scope. |
| 3. Rewrite stale claims | [step-3-rewrite-stale-claims.md](step-3-rewrite-stale-claims.md) | 9 exact proposed replacement passages (text only). |
| 4. Section hygiene | [step-4-section-hygiene.md](step-4-section-hygiene.md) | 61 docs scanned; 0 violations; prior violation now fixed. |
| 5. Link continuity | [step-5-link-continuity.md](step-5-link-continuity.md) | 0 broken links; prior two broken links now fixed; `navigation.md` needs no change. |
| 6. Validation | [step-6-validation.md](step-6-validation.md) | `lat check` unavailable; `bun run check` non-test gates green, test stage blocked. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked, in-scope doc fixes separated from out-of-scope blockers. |
| Raw evidence | [validation-evidence.md](validation-evidence.md) | Actual command outputs and reproduction steps. |

## Cross-cutting facts

- `docs/reference/scripted-year-baseline.json` records profit cents `-470,673 / +883,993 / +1,511,275` for seeds `1/2/3`; the docs still say `-478,835 / +945,707 / +1,469,650`.
- `scripts/check-reference-year.ts:13` pins `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`; `:41-52` enforces the published flag bidirectionally. `bun run reference:check` passes.
- `src/farmbench/validity/gates.ts:17-27` includes `V10`; `:174-185` names it `Ranked sample sufficiency`; `:240-242` evaluates it when ranking evidence is supplied.
- `scripts/check-golden-updates.ts` is a standalone script; no `package.json` script or CI workflow invokes it.
- `tests/unit/zz-todo-v3-contracts.test.ts:758-799` fails reproducibly: `runLeaderboard` writes a rankability warning to the error sink that the test asserts must be empty.
- No source, test, config, `lat.md/`, `README.md`, `plans/`, `deferred/`, or generated file was modified by this audit.
