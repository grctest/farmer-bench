# Documentation-state reconciliation — index

This folder is an **analysis-only, read-only audit** of FarmBench's human-facing documentation against the code and shipped artifacts. No repository file was edited, created, renamed, or deleted outside this folder. Every "fix" below is proposed prose/evidence for a later, separately authorized implementation pass.

## Scope and method

- Read in full: `README.md`, `lat.md/lat.md`, `lat.md/cli-and-operations.md`, `lat.md/cli-commands.md`, `lat.md/validity.md`, `lat.md/validity-evidence.md`, `lat.md/testing-readiness.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`.
- Programmatically scanned all 59 non-test `lat.md/*.md` docs for section hygiene and wiki-link continuity, and grepped them for profitability/readiness phrasing. Per the spec, `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, and `deferred/` were excluded from the source-of-truth read.
- Verified against entry points rather than other prose: `src/farmbench/cli.ts`, `src/farmbench/cli/commands/run.ts`, `src/farmbench/cli/commands/play.ts`, `src/farmbench/runner/play.ts`, `src/farmbench/runner/dispatcher-scripted.ts`, `src/farmbench/validity/gates.ts`, `src/farmbench/validity/methodology.ts`, `src/farmbench/engine/facade.ts`, `src/farmbench/engine/tick.ts`, `scripts/check-reference-year.ts`, `scripts/reference-year.ts` (via its checker), `package.json`, and `docs/reference/scripted-year-baseline.json`.
- Fixed seed `1` (plus seeds `2`/`3` from the committed artifact). **No live model provider was invoked.**
- `bun` was not on `PATH`; probes used `node_modules/.bin/bun` (1.3.14, the pinned version) and `/workspace/.tools/bun` (1.4.4) for a version cross-check. The `lat` CLI is not installed; the `lat_check` MCP tool was used and returned only `Check failed`, so structural validation was reproduced manually.

## Verdict

The command surface, no-op/scripted driver split, validity gates, methodology checks, and phase clock are accurately documented and run at seed 1. The **readiness/profitability narrative is stale**: `docs/reference/scripted-year-baseline.json` now records all three fixed seeds profitable with an enforced floor, while `README.md`, `lat.md/validity-evidence.md`, and five passages in `lat.md/agent-readiness.md` still describe a no-floor, all-seeds-losing state. Three audit families described as "not yet run" have in fact produced 55/59/7 audit folders. One broken wiki link, one unresolvable link placeholder, and one overlong section lead explain the `lat check` failure.

## Document index

| Step | Document | One-line result |
|---|---|---|
| 1. Claim inventory | [step-1-claim-inventory.md](step-1-claim-inventory.md) | 63 behavioral/readiness claims extracted from `README.md` and 8 focus `lat.md` docs. |
| 2. Evidence check | [step-2-evidence-check.md](step-2-evidence-check.md) | Status-bearing checklist: 41 implemented, 7 partial, 15 stale/planned. |
| 3. Rewrite stale claims | [step-3-rewrite-stale-claims.md](step-3-rewrite-stale-claims.md) | 15 claims need rewording; exact replacement prose deferred to `findings-and-fixes.md`. |
| 4. Section hygiene | [step-4-section-hygiene.md](step-4-section-hygiene.md) | 58/59 docs pass; 1 overlong lead (489 chars). |
| 5. Link continuity | [step-5-link-continuity.md](step-5-link-continuity.md) | 2,680 links checked; 2 issues + 1 precision improvement. |
| 6. Validation | [step-6-validation.md](step-6-validation.md) | `lat check` FAIL, `bun run check` FAIL at lint; all advertised CLI commands PASS at seed 1. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-14, severity-ranked, with exact file/symbol/line evidence and proposed text. |

## Cross-cutting facts

- The reference artifact is current: the seed-1 CLI probe returned `navCents` 21,840,453 and `finalHash` `ce216cfd…b4a29`, matching `docs/reference/scripted-year-baseline.json:17-23` exactly.
- `scripts/check-reference-year.ts:12-13` defines `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` and `:40-49` fails any attempt that is not `profitable` or is below that floor. `bun run reference:check` passes.
- `bun run check` is an 18-stage chain (`package.json:15`); it currently stops at stage 1 (`biome check`), so the type/arch/test stages were not reached by that command.
- No source, test, config, `lat.md/`, `README.md`, `plans/`, `deferred/`, or generated file was modified by this audit.
