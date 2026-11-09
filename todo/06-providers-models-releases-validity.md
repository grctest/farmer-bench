# Providers, documentation, UI, benchmark validity and seasons — M10–M13

Scope: provider adapters and session loops, context contracts, telemetry,
orchestration, leaderboard reports, preflights, pilots, documentation and
release workflows, operator and contributor guides, ADRs, planning lint, public
UI surfaces, season seeds, leaderboards, run archives, outcome handling, prompt
parity, model boundaries, validity gates, external review, errata and result
provenance.

Primary sources:

- `plans/23-benchmark-validity-and-evaluation-protocol.md`
- `plans/12-architecture.md`
- `src/farmbench/providers/`
- `src/farmbench/season/`
- `src/farmbench/validity/`
- `src/farmbench/engine/season-seed.ts`
- `src/farmbench/runner/`
- `scripts/validity-gates.ts`
- `scripts/check-golden-updates.ts`
- `scripts/check-security.ts`
- `scripts/generate-release-manifest.ts`
- `scripts/realities_matrix.ts`
- `docs/`
- `tests/unit/providers/`
- `tests/unit/runner/`
- `tests/unit/validity/`
- `tests/unit/scripts/`

This is the least implementation-complete major area. It contains important
plumbing—telemetry classifiers, leaderboard logic, bundle checks, validation
gates and season helpers—but very little provider orchestration, release
automation, public documentation workflow or benchmark-season execution.

## M10 — evaluator and provider adapters

| ID | Acceptance focus | Implementation found | Test evidence | Remaining issue | Audit |
|---|---|---|---|---|---|
| M10-01 | Internal tool-call types and scripted adapter parity | Provider types, mock adapter, scripted/dispatcher parity paths | Direct/dispatcher hash and mock construction checks | No provider-backed adapter reuse or evaluation-contract proof | **Partial** |
| M10-02 | OpenRouter tools, context, usage, errors and fixtures | Chat invocation with tool/temperature/timeout surface, usage breakdown, latency, `ProviderError` taxonomy, `listModels`/`preflight` | API-key rejection only | No live contract, latency-distribution or tool-round-trip tests | **Partial** |
| M10-03 | Ollama listing, context, preflight, usage and integration tests | Chat invocation with tool mapping, temperature, usage split, `ProviderError` taxonomy, `listModels`/`preflight` | Construction only | No server, context-window or integration behavior | **Partial** |
| M10-04 | Provider session loop over a full recorded day | `providers/session.ts`: morning-to-night loop, fresh per-phase prompts, recorded transcript windows, tool-call JSON contract, explicit failure entries | Round/phase/persistence spot checks | No orchestrated full-day provider fixture or evaluation-contract proof | **Partial** |
| M10-05 | Fresh daily context, recorded windows and explicit failures | `providers/session.ts` `buildDayPrompt` fresh context, recorded windows, truncation, explicit failures, optional prompt-only stance line, plus `discoverObservationChars` model-context window discovery | Briefing, observation and `measurement` stance-prompt spot checks | No full prompt-assembly contract tests or window-discovery proof | **Partial** |
| M10-06 | Observable empty, failure, interrupted and harness cases; score at stop NAV | Failure classifier, run persistence, finalization and reconciliation helpers | No classifier/telemetry/session tests found | No durable telemetry, reconciliation or stop-point scoring proof | **Partial** |
| M10-07 | Season seed × model orchestration with concurrency controls and medians | `season/orchestration.ts` declared-only execution, bounded parallelism, run manifests, no-retry rule, per-model median NAV | None for orchestration | No run-manifest persistence, leaderboard-path medians or retry-rule docs | **Partial** |
| M10-08 | Validated leaderboard plus per-model cost/token reports | Leaderboard construction/validation and CLI export, plus manifest usage/latency capture and `buildModelCostReports` (tokens, latency, rounds, optional costed rates) | Tie, median and JSON checks | No leaderboard-path cost integration | **Partial** |
| M10-09 | Preflight credentials, models, SDK/schemas, context and secret handling | Basic liveness check | None found | No compatibility, tool-schema or context checks; no failure/redaction wiring | **Partial** |
| M10-10 | Multi-model pilot, variance/friction review and official N selection | None found | None | Entire pilot and confirmation workflow absent; pilot is explicitly unauthorized | **Blocked** |

## M11 — documentation, release and hardening

| ID | Acceptance focus | Implementation found | Test evidence | Remaining issue | Audit |
|---|---|---|---|---|---|
| M11-01 | Buildable docs and missing-API failure gate | TypeDoc command and generated API output plus `scripts/check-docs-coverage.ts` gate (63.6%, 60% ratchet) | None | No CI failure enforcement and coverage below full | **Partial** |
| M11-02 | Committed generated tool/error/catalog references | Reference generator and committed JSON artifacts | None | No freshness/CI drift validation | **Partial** |
| M11-03 | External methodology derived from plans and checked by examples | `validity/methodology.ts` six executable plan-referenced formula checks, all passing | None | No external document | **Partial** |
| M11-04 | Dependency, secret, redaction and pinning audit with threat note | Minimal secret scan, logging redaction and pinned package manager | None | No audit report, threat model, dependency review or pinning tests | **Partial** |
| M11-05 | Tag → install/build/test/smoke → publish source and release file | Stub release-manifest script plus `scripts/release-check.ts` version/changelog/manifest gate, passing | None | No workflow, install/build/smoke chain or dry-run evidence | **Partial** |
| M11-06 | Operator setup guide validated by a second person | Fragmentary README and settings code | None | No guide or walkthrough evidence | **Missing** |
| M11-07 | Catalog contribution and sample-row PR process | Generic contribution references only | None | No catalog-specific guide or passing sample-row test | **Missing** |
| M11-08 | Resolve or defer every Plan 14 §5 open question with ADRs | Template plus one engine ADR | None | No closure map or blocker disposition | **Missing** |
| M11-09 | Planning-docs lint and PR CI | `scripts/lint-plans.ts` dead-reference, task-ID and audit-status checks, passing | None | No PR CI wiring and narrower rules (dates, counts) remain unchecked | **Partial** |

## M12 — play UI and public results

| ID | Acceptance focus | Implementation found | Test evidence | Remaining issue | Audit |
|---|---|---|---|---|---|
| M12-01 | Human play client using exposed routes in `play` mode | `runner/play.ts` briefing/call/advance routes with history | None | No play entrypoint, mode or human-day path | **Partial** |
| M12-02 | Step-through bundle replay with ledger, events and diffs | `runner/replay-cursor.ts` step/seek cursor with ledger, event and diff views; `readSnapshotStates` reader | Shape checks only | No visual viewer or stepping UI | **Partial** |
| M12-03 | Static leaderboard site from JSON and bundles | JSON writer only | None | No site or build | **Missing** |
| M12-04 | Telemetry-derived per-run narrative checked against logs | `runner/narrative.ts` evidence-referenced narrative builder and renderer | None | No accuracy review against logs | **Partial** |

## M13 — benchmark validity and seasons

| ID | Acceptance focus | Implementation found | Test evidence | Remaining issue | Audit |
|---|---|---|---|---|---|
| M13-01 | Seed commitment verifies against operator seed; public artifacts stay clean | Commitment, verification and containment helpers | None found | No verification, disclosure or private-archive enforcement | **Partial** |
| M13-02 | Exact ties share rank; failures enter median at stop-point NAV | Median/tie leaderboard math | Synthetic tie/failure checks | No forced-liquidation or interrupted-run scoring integration | **Partial** |
| M13-03 | Season report contains commitment/hashes/outcome and reproduces from bundles | Minimal report constructor and CLI | None found | No commitment/hash metadata or rebuild test | **Partial** |
| M13-04 | `verify_bundle` integrity without re-execution and report-from-score reproduction | Bundle and state/archive verifiers plus bundle command | Tamper, round-trip and `verify-run` checks | No bundle-command test or saved-score report reproduction | **Partial** |
| M13-05 | Shared seeds, archived attempts, no reruns/retries/restarts | Seed-set commitment, expansion and lifecycle/closure guards | None found | No run creation/operator/report integration | **Partial** |
| M13-06 | Outcome evidence retention and post-run discovery; only harness failures replaced | Failure classifier and season lifecycle/archival helpers | No outcome/telemetry/session tests found | No evidence retention, discovery or replacement-only-harness proof | **Partial** |
| M13-07 | Prompt parity and cross-day memory blocking | Fingerprint recording per transcript window plus `comparePromptParity` window comparison; scratchpad clearing at day close; prompt-only stance line leaves the neutral default fingerprint byte-identical (`runner/stance.ts`, `providers/session.ts`) | `measurement` neutral/stance prompt checks | No bundle comparison integration or adapter-detection thresholds | **Partial** |
| M13-08 | No runner files/shell/network/credentials/seed in agent reach; capability tests fail correctly | `validity/capabilities.ts` forbidden-capability matrix (system tools, secret schemas, oracles), all denied | No boundary tests found | No enforcement test suite or secret-exposure gate in CI | **Partial** |
| M13-09 | One command reports pass/fail evidence for V1–V9 | Gate evaluators and release CLI | Only scripted-tick determinism checks; no gate-evaluator tests | No automated archive/exploit/dominance/calibration collection | **Partial** |
| M13-10 | External domain review recorded before first season | Evidence and crosswalk docs only | None | No reviewer, scope or findings | **Blocked** |
| M13-11 | Preserve results, require new runs for rule changes, fix reporting bugs from records | `validity/errata.ts` versioned correction register with rerun rule (no errata issued) | None found | No issued errata, versioning policy doc or planted-bug recovery test | **Partial** |
| M13-12 | Schema-valid record with rules/catalog/scoring/build/runner/model/settings/horizon/commitment/bundle metadata | Sealed result schema, validators and sealer | None found | No population from runs, storage wiring or schema tests | **Partial** |

## Area verdict

Most benchmark-evaluation work is still scaffolding and specifications. Plenty of
plumbing exists for runs, bundles, validity checks and seasons, but the live
provider loop, orchestration, calibration, adverse testing, report integration,
release automation, documentation workflows, UI artifacts and external validation
are absent.

> **Progress update (2026-11-08, continued session):** M10-02/M10-03 narrow
> their gaps (error taxonomy, usage breakdown, latency, tool-call surface,
> timeouts, `listModels`/`preflight`; live contract tests still absent).
> M10-04 moves from **Missing** to **Partial** (`providers/session.ts` full-day
> loop with fresh per-phase context, recorded windows, tool-call JSON contract
> and explicit failure entries; full recorded-day provider fixture still open).
>
> **Progress update (2026-11-08, batch 4):** M10-07 moves from **Missing** to
> **Partial** (`season/orchestration.ts`: declared-only execution with
> bounded parallelism, run manifests, no-retry rule, per-model median NAV —
> verified end-to-end with the mock adapter; run-manifest persistence, retry
> rules documentation and median aggregation through the leaderboard path
> still open).
>
> **Progress update (2026-11-08, batch 7):** M11-09, M13-07 and M13-08 move
> from **Missing** to **Partial** (`scripts/lint-plans.ts`: dead-reference,
> task-ID and audit-status checks, passing on the live docs;
> `providers/session.ts` `comparePromptParity` window comparison;
> `validity/capabilities.ts` forbidden-capability matrix, all denied. PR CI
> wiring, bundle comparison integration and enforcement tests still open).
>
> **Progress update (2026-11-08, batch 8):** M10-05, M11-01, M12-04 and
> M13-11 move from **Missing** to **Partial** (M10-05 was already built in
> batch 3 — `buildDayPrompt` fresh context, recorded windows, truncation,
> explicit failures — and is now recorded; `scripts/check-docs-coverage.ts`
> API gate at 63.6% with a 60% ratchet; `runner/narrative.ts`
> evidence-referenced run narratives; `validity/errata.ts` versioned
> correction register with rerun rule. Contract tests, CI enforcement,
> accuracy review and issued errata still open).
>
> **Progress update (2026-11-08, batch 9):** M11-03, M11-05, M12-01 and
> M12-02 move from **Missing** to **Partial** (`validity/methodology.ts` six
> executable plan-referenced formula checks, all passing;
> `scripts/release-check.ts` version/changelog/manifest gate, passing;
> `runner/play.ts` briefing/call/advance routes, verified with history;
> `runner/replay-cursor.ts` step/seek cursor with ledger, event and diff
> views over committed snapshots plus a new `readSnapshotStates` reader.
> External methodology document, release workflow chain, play client/mode
> and visual viewer still open).
