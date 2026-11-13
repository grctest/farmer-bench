# 27 — Platform: Primitives, State, Runner Core, Providers, CI (remaining wiring)

Merged best-concept items: M0-09, M1 (guards), M3 remainder, M6-05/06/12/14 remainder, M7-12 (done — guard),
M9-11 CI remainder, M10-01/02/03/04/05/07/08/10 remainder, M13-01/02/03/06/07/08/10, X-02/03/04/06/07.
Lane: coding. No mechanic changes in this chunk — plumbing, contracts, gates.

## Owned files (exclusive)

`core/*`, `clock*`, `state/*`, `invariants*`, `persistence/*`, `run-manager*`, `tools/registry.ts`,
`tools/dry-run.ts`, `runner/dispatcher.ts`, `runner/session*.ts`, `observe.ts`, `memory.ts`, `providers/*`,
`settings*`, `.github/workflows/*`, `scripts/checklist-audit.ts`, `scripts/docs_tools.ts`, `scripts/*lint*`,
`scripts/check-*.ts`.
Tests owned: `*core*`, `*clock*`, `*invariant*`, `*persist*`, `*run-manager*`, `*store*`, `*facade*`,
`*dispatcher*`, `*dispatch*` (runner), `*batch*`, `*session*`, `*provider*`, `*preflight*`,
`*observation*`, `*memory*`, `*briefing*`, `*leak*`, `*reference-drift*`, `*registry-schema*`,
`*arch*`, `*orphan*`, `*file-size*`, `*docs*`, `*checklist*`, `*smoke*`, `*e2e*` (runner paths).

## Already done (guard only)

`M6-04` rounds, M3 WAL/crash/manager/facade, M7-12 `dry_run` + doc drift, memory limits + archival, transcript attach +
overflow flag, `TOOL_NOT_AVAILABLE` gating, `docs:tools` manifest (225 schemas after 2026-11-12 pay_payroll dedup; gitignored artifact — regenerate in CI).

## Tasks

### A. CI restoration (M0-09, M9-11, X-08 — workflows restored 2026-11-12, UNCOMMITTED)
`.github/workflows/ci.yml` + `golden-update.yml` exist in the working tree (untracked — commit them). Local `bun run check`
components verified green 2026-11-13 (lint clean, tsc clean, arch/file-size/catalog/realities/checklist green, goldens green).
Remaining: commit + observe one green PR run (impossible without push permission — earliest opportunity).
Size S.

### B. Observation depth (M6-05 remainder)
Broader day-result outcome coverage beyond work-order/ledger/P&L (non-order operation outcomes surface only via
postings/events today). Transcript delivery + date-resolved briefing are DONE — do not re-do. Size S–M.

### C. Tool-schema depth (M6-14, M7-12 remainder)
Schema-version field in `exportToolSchemas`; provider schema-parity check (prompt-parity exists — mirror it);
per-tool happy/queued/rejected matrix tests; explicit `dry_run` argument schemas (`additionalProperties:true` today,
no explicit property). Size M.

### D. Provider + session depth (M10-01/02/03/04/05/07/08)
Scripted adapter parity (in-process drivers — verify, mostly exists); OpenRouter/Ollama contract tests + SDK-behavior
parity; session loop fixture over a full recorded day; prompt assembly (fresh conversation/day, context discovery,
no silent truncation — overflow flag exists, complete the surface); orchestrator N×M runs + manifests (failure
recorded, never retried; median includes stop-NAV); leaderboard JSON + per-model cost/token reports (command exists —
complete the orchestration). M10-10 pilot itself is 26's task F. Size L.

### E. Validity protocol mechanics (M13-01/02/03/06/07/08)
Season-seed commitment handling, leaderboard shared-tie ranking (exists — verify), season report rebuild, `verify_bundle`
(no re-execution — exists, verify), committed-set season manager integration (exists — verify), outcome-classification
wiring (durable evidence + stop-point scoring — verify against 26's telemetry), prompt-parity check (exists — verify +
block cross-day provider memory), model-boundary checks (no secrets/seed in prompts — verify + planted-bad-adapter test).
Mostly verify-and-close; write the missing tests, not new mechanics. Named gaps (2026-11-13):
`evaluateOutcomes` all-status matrix, seed-set fingerprint through `season/cli.ts` to V1, season-report-rebuild vs
bundle match. Size M.

### F. M13-10 review mechanics (DONE 2026-11-12 — `plans/28-external-review-register.md` + `plans/review-findings.json` exist, register empty).

### G. Cross-cutting hygiene (X-02/03/04/06/07)
Magic-number lint on `engine/systems/`; new-system checklist (state model, tick registration, invariants, metamorphic,
telemetry, docstrings); operator telemetry (tool usage, error codes, queue depth, capacity, event latency, token use,
per-system NAV); estimate registry (`source: estimate` + owner + issue); count-statement sync (ledger, Plan 25, README).

## Acceptance
Owned tests green; `bun run check` fully green in CI; no mechanic behavior changes (any failing mechanic test is a
regression in your diff — revert, don't "fix" the test).

## Needs from other chunks (2026-11-12 session — ALL RESOLVED 2026-11-13, verified green)
- ~~23: duplicate `pay_payroll`~~ — deleted; canonical `labor-payroll.ts` kept; registry-schemas green.
- ~~22/23 lint failures~~ — fixed via `biome check --write`; full `biome check` clean.
- ~~24/21 tsc failures~~ — fixed (test-only cast); `tsc --noEmit` clean.
- 26: three validity tests still missing (`evaluateOutcomes` matrix confirmed absent; seed fingerprint + report-rebuild need verify-vs-write decision — see task E).
