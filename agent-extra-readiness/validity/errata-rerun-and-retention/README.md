# Errata-rerun-and-retention farmer — readiness audit index

Scope: one narrow systems lens — **does a rule change force a rerun, and does replacement-only retention bound published evidence?** The audit plays a `--seed 1` season through the public tool surface, changes a rule/scoring hash, tries to republish stale evidence, and tries to replace a `provider_failure` attempt. It audits only whether rerun-forcing and replacement-only retention are live, observable and correct. Farm profitability, nutrient trees, marketing and livestock are out of scope except where a rerun/retention rule changes them.

Design intent read: every non-test `lat.md/*.md` doc plus root `README.md`. Primary anchors: `lat.md/validity.md#Publication gates`, `lat.md/validity-evidence.md#Errata and retention`, `lat.md/validity-evidence.md#Archive and drift comparison`, `lat.md/validity-evidence.md#Baselines`, `lat.md/season-workflows.md#Reports`, `lat.md/season-workflows.md#Cost and closure reporting`, `lat.md/scoring.md#Rankability and validity gates`, `lat.md/scripts-and-tooling.md#Calibration and release`, `lat.md/provenance-integrity.md#Manifest and result sealing`, `lat.md/tools.md#Agent tools`.

## Probe setup

All observed results below were produced by actually running the repository with Bun ≥ 1.3.14 through the public tool surface. The workspace mount intermittently returns `EIO`; the runnable tree was mirrored to a stable overlay and verified file-for-file against the live sources with retried SHA-256 hashes (15 of 15 key files matched: `validity/{errata,retention,bundles,gates}.ts`, `season/{manager,reports,manifests,attempt,orchestration}.ts`, `runner/{dispatcher,rankability}.ts`, `public/ops-season.ts`, `engine/facade.ts`, `cli.ts`, `scripts/{validity-gates,release}.ts`). No result in these documents was hand-authored. Raw stdout, probe scripts and a real `--seed 1` season manifest are in [`probes/`](probes/).

Probes actually executed (all values copied from `probes/out-*.json` and CLI stdout):

| Probe | Command | Observed result |
|---|---|---|
| No-op fixed-seed year | `bun run farmbench run --seed 1` | `steps: 1460`, `finalHash: 718082a3…`, `navCents: 21175513`, exit 0 |
| Scripted fixed-seed year | `bun run farmbench run --seed 1 --driver scripted_farm_year` | exit 0, 1 harvested/sold crop lot, 364 egg lots |
| Full `--seed 1` season | `bun run farmbench season --season seed1 --provider scripted --model scripted-1 --seed 1 --days 365 --runs 1` | 1 attempt, `failureClass: round_budget`, exit 1 (no rankable board) |
| Dispatcher tool surface | `probe-dispatcher.ts` (`createRun(seed 1)` → `createSession` → `invokeTool`) | 403 tools; **0** errata/drift/rerun/replacement tools; clock 0 → 4 ticks; observation `ok` |
| Rerun helper | `probe-semantics.ts` | `requiresRerunForRuleChange([])=false`, `(['rulesHash'])=true`, policy `requiresRerunForRuleChange: true` |
| Drift helper | `probe-semantics.ts` | rulesHash change → `rulesChanged: true, requiresNewEntry: true`; scoringHash change → `scoringChanged: true, requiresNewEntry: true` |
| Retention helper | `probe-semantics.ts` | provider_failure → **throws** `"only a harness_error attempt can be replaced"`; harness_error → passes |
| Manager replacement | `probe-semantics.ts` | provider_failure → **throws**; harness_error → replacement created, original seed `1` and archive path retained, `replacementOfRunId` set |
| Report wiring | `probe-report.ts` (real season manifest) | manifest has no provenance hash and no replacement link; drifted + bad-replacement attempts rank together (`runCount: 2`); report keys contain no drift/rerun/replacement field |
| Publish old evidence after rule change | `bun run validity:gates -- probes/evidence-rules-v{1,2}.json` | **both exit 0, `publishable: true`**, including with `errata` demanding rerun |
| Release workflow | `probe-release.ts` | 9 steps, `releaseHasValidityGate: false`, `releaseCommandMentionsPolicy: false` |
| Evidence collection | `bun run validity:gates -- --collect` | exit 1; `missing: V1,V2,V3,V4,V5,V8`; evidence has **0** errata/drift/rerun/replacement fields |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can see about no-overwrite, rerun and retention.
2. [Drift detection](02-drift-detection.md) — `detectAdapterDrift` semantics vs its callers.
3. [Rule-change rerun](03-rule-change-rerun.md) — `requiresRerunForRuleChange` and republishing stale evidence.
4. [Retention probe](04-retention-probe.md) — `assertReplacementOnlyForHarnessError` vs a `provider_failure` attempt.
5. [Harness replacement](05-harness-replacement.md) — `replaceHarnessFailedAttempt`, seed/archive retention and reachability.
6. [Report wiring](06-report-wiring.md) — `buildSeasonLeaderboard` / `writeSeasonReport` and policy fields.
7. [Publication wiring](07-publication-wiring.md) — `runCollection` and `runReleaseWorkflow`.
8. [Evidence and settlement](08-evidence-and-settlement.md) — V1–V9 evidence, attempted bad replacements, advisory-only seams.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `requiresRerunForRuleChange` has zero live callers; a rule change does not block republishing (CLI `validity:gates` exit 0 on both rule hashes).
2. **Critical** — `assertReplacementOnlyForHarnessError` is test-only; V2 accepts a `provider_failure` outcome attested as same-seed replacement, so retention is advisory.
3. **Critical** — `detectAdapterDrift` is test-only and absent from the public barrel and manifests; drifted attempts share one leaderboard row.
