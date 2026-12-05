# Verification — hands-off delegator (88)

## Constraints honoured

- **No bash/shell, no tests/lint/typecheck/`lat check`/scripts/providers.**
  Tools used: `read`, `glob`, `grep`, `lat_locate`, `write` only.
- **Runtime NOT re-probed.** No dispatcher run was executed; runtime success
  is never claimed. Claims are labelled source-verified (SV),
  source-derived arithmetic, committed-artifact, or historical.
- **Writes only** under `prompt_results/agent-readiness-v6/hands-off-delegator-farmer/`.
  No source, tests, catalogs, configuration, `lat.md/`, or prompts modified.

## Documents read

- Prompts: `88-hands-off-delegator-farmer.md` (full, §§1–6 + footer notes).
- Root: `README.md`, `CHANGELOG.md` (full).
- `lat.md/` §1 list: enumerated all direct `lat.md/*.md` via glob (59 files;
  `lat.md/tests/**` and `lat.md/.cache/**` excluded per prompt). Focus files
  read directly: `machinery-labor.md` (Labor / Hiring, morale, and comp /
  Worker performance and coaching / Worker skill, authority, and standing
  rosters), plus leads in `scheduler.md`, `finance*.md`, `scoring.md`,
  `invariants.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`,
  `navigation.md`, `agent-readiness.md`, `remediation-state.md`,
  `code-quality-improvements.md` as named in §1. `lat locate` was tried for
  three sections ("Labor Hiring morale comp…", "Crop history rotation",
  "Genetics breeding…") and returned no matching sections; direct reads were
  substituted and the limitation is recorded here rather than hidden.
- Not read: `plans/`, `deferred/`, prior audit folders (per §1 source-first).

## Symbol / caller existence checks (grep-verified)

Registry/dispatcher: `TOOL_REGISTRY`, `providerVisibleTools`,
`exportToolSchemas`, `availableToolsForState` (`registry.ts:584,745,771,837`);
duplicate-name throw (`:644-646`); single `get_delegation_status`
(`registry/delegation.ts:330`, exactly 1 grep hit in registry layer).
Delegation: `canSupervise`, `orgChart`, `assignReport`, `assertOrgHierarchy`,
`delegateWorkOrder`, `foremanCanAssign`, `FOREMAN_BLOCKED_OPERATIONS`,
`verifyTask`, `reinstructTask`, `advanceDelegationNight`,
`FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`. Performance:
`taskReviewScore`, `performanceScore`, `delegationQuality`,
`advanceWorkerPerformanceNight`, `setAutonomyPolicy`, `coachWorker`,
`warnWorker`. Authority: `withinSpendAuthority`, `setSpendLimit`,
`delegatedJobCostCents`, `MAX_SPEND_AUTHORITY_CENTS` (grep: definition +
callers in `delegation.ts:703`, `scheduler/index.ts:376`). Night:
`createLaborSystem`, `runNightDomainPasses` (`labor-system.ts:818,826,828,854,954`).
Rankability break: `verificationRankabilityConsequence` (definition +
`shouldExcludeFromRanking` only), `delegationVerificationTelemetry`,
`verificationFieldsFor` (callers in records/observe/scoring — none in
season/validity producers), `resolveNightEmergency` (definition + Night
persisted caller + direct tool caller — contradicts "no Night caller").

## Arithmetic used (source-derived, not runtime)

- Fresh-crew `taskReviewScore = min(0.5, 0.85) = 0.5`; pure-auto ceiling 0.6
  (Stage 3). Constants: `DEFAULT_DELEGATION_QUALITY=0.5`,
  `DEFAULT_PERFORMANCE_SCORE=0.85`, auto-ok credit 0.6, override floor 0.9.
- Authority proxy: max(5,000c, 1,800c × acres), cap 10,000,000c.

## Evidence items & provenance

No executed evidence items exist (no probe authorized/run). Seed 1, single
ruleset (README: realism physics are the sole baseline, no `--ruleset`),
default opening scenario, 365-day horizon appear **only** in proposed
regressions. `README.md:3` reference losses (−23,045,970 / −27,508,202 /
−16,597,981 cents, seeds 1–3) are committed-artifact evidence about the
scripted driver, explicitly not about this persona.

## Limitations

Source-only audit can establish defects and impossibilities; it cannot prove
dispatcher success, Night ordering at runtime, or profitability. Line numbers
are current-source leads at audit time. Fixes in `findings-and-fixes.md` are
proposals requiring the operator's normal test/lint chain (not run here).
