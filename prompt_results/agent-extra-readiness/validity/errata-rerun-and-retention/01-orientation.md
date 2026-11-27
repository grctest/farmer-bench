# Stage 1 — Orientation

An agent must be able to see the no-overwrite and rerun policies before it spends a season; otherwise it cannot plan a valid replacement.

## What the docs promise

- `lat.md/validity-evidence.md#Errata and retention` says errata records corrections and retention keeps "replacement-only evidence bounded", naming `ERRATA_VERSION_POLICY`, `requiresRerunForRuleChange`, `assertReplacementOnlyForHarnessError`, `indexRetainedEvidence` and `discoverRetainedEvidence`.
- `lat.md/validity-evidence.md#Archive and drift comparison` says `detectAdapterDrift` "flags adapter divergence".
- `lat.md/validity.md#Publication gates` describes V1–V9 as evidence-driven and "never heuristic".
- `lat.md/season-workflows.md#Cost and closure reporting` says `assertSeasonCloseable` validates the attempt set and `replaceHarnessFailedAttempt` "controls harness-failure replacement".
- `ERRATA_VERSION_POLICY` (`src/farmbench/validity/errata.ts:21`) publishes `preserveHistoricalRecords: true`, `overwriteHistoricalEvidence: false`, `requiresRerunForRuleChange: true` and four correction kinds (E1 engine, E2 exploit, E3 reporting, E4 docs).

## What the agent can actually observe

A `--seed 1` dispatcher probe (`probe-dispatcher.ts`) created a real run and session through `createRun` → `createSession` → `invokeTool`:

- `toolCount: 403`. Filtering every tool name for `errata|drift|rerun|replace|publish|release|provenance` returned only `release_lien` and `release_beneficials` — both unrelated agriculture tools. **There is no policy tool.**
- `get_observation` succeeded, but its keys (`fields`, `herds`, `workOrders`, `deadlines`, `opportunities`, …) contain no errata, drift, rerun or retention view.
- The clock advanced from `ticks: 0` to `ticks: 4` (day 1 → day 2) through four real phase commits, so the dispatcher surface itself is live and mutating.

`farmbench --help` confirms the CLI has no `errata`, `drift`, `replace` or `publish` subcommand; `season` only runs and reports attempts.

## Verdict

**Broken for an AI agent.** The policies exist in `lat.md` and in code constants, but no tool, observation or CLI path exposes them. The agent cannot check whether a rule changed, cannot see an errata register entry, and cannot request a bounded replacement. Orientation is documentation-only; the first actionable gap is that the public barrel `src/farmbench/public/ops-validity.ts` does not export `errata.ts`, `retention.ts` or `bundles.ts` at all (verified by inspecting that barrel and `public/validity.ts`), so even a code-writing agent must reach into internal paths.

Fix: add read-only tools `get_publication_policies`, `get_evidence_drift` and `get_retained_evidence`, and re-export the three helper modules from `src/farmbench/public/ops-validity.ts`. See [findings-and-fixes.md](findings-and-fixes.md) F10.
