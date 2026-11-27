# Findings and fixes — errata rerun and retention farmer

Severity-ranked; each finding cites a live-caller chain or a probe actually run.

---

## F1 — HIGH — `detectAdapterDrift` has no production caller

**Finding.** `src/farmbench/validity/bundles.ts#detectAdapterDrift:85-115` correctly flags six provenance dimensions including `rulesHash`/`scoringHash`, but its only callers are tests.

**Evidence (chain).** Grep: definition at `bundles.ts:85`; `tests/unit/validity/scoring-validity.test.ts:39,412,572`. No `season/reports.ts`, `cli/commands/leaderboard.ts`, `scripts/release.ts` or `scripts/validity-gates.ts` caller.

**Evidence (probe).** Inline `bun -e` on valid provenance: changing `rulesHash` → `{rulesChanged:true, requiresNewEntry:true}`; changing `scoringHash` → `{scoringChanged:true, requiresNewEntry:true}`.

**Impact.** Adapter/rule drift cannot force a separate leaderboard row; stale rows survive silently.

**Fix.** Call from `season/reports.ts#buildSeasonLeaderboard:109-130` against committed provenance and exclude/split rows when `requiresNewEntry`.

**Regression scenarios.** Positive: all manifests match committed provenance → ranked board. Negative: one `scoringHash` differs → separate row or exclusion plus report field.

---

## F2 — HIGH — `requiresRerunForRuleChange` is policy-only

**Finding.** `errata.ts#requiresRerunForRuleChange:103-107` and the `ERRATA_VERSION_POLICY.requiresRerunForRuleChange:true` constant (`:30`) are never consulted by a report or release path.

**Evidence (chain).** Repo grep: definition and policy literal only; `season/reports.ts` does not import `errata.ts`.

**Impact.** A rule change can be "handled" by an errata note while old results remain published, contrary to `lat.md/validity-evidence.md:37`.

**Fix.** Wire into `scripts/release.ts#runReleaseWorkflow` and `buildSeasonLeaderboard`; when true, require fresh seeded runs and exclude stale manifests.

**Regression scenarios.** Positive: empty changed-rule list → no rerun. Negative: `['rulesHash']` → stale manifests excluded, release blocked.

---

## F3 — HIGH — Replacement policy is library-only, not a gate

**Finding.** `retention.ts#assertReplacementOnlyForHarnessError:66-89` has no production caller (tests only). `season/manager.ts#replaceHarnessFailedAttempt:236-294` enforces an equivalent check but is exported only through `public/ops-season.ts:47`; there is no dispatcher tool or CLI command.

**Evidence (probe).** Inline `bun -e`: replacing a `provider_failure` attempt → `Error: only a harness_error attempt can be replaced`.

**Impact.** No agent-visible rejection code and no release/report check; a bad replacement cannot be observed as a blocked publication.

**Fix.** Add a `replace_failed_attempt` dispatcher tool returning specific codes, call the published policy helper from the manager, and add a `replacements` section to `SeasonReport` that release validates.

**Regression scenarios.** Positive: archived harness_error + same seed → replacement declared, original retained. Negative: provider_failure → non-destructive `NOT_HARNESS_ERROR`, no state change.

---

## F4 — MEDIUM — Leaderboard and report ignore drift/rerun/replacement

**Finding.** `season/reports.ts#buildSeasonLeaderboard:109-130` ranks only on `isRankable`; `#buildSeasonReport:133-208` tallies outcomes/tokens/costs; `#writeSeasonReport:292-299` checks only seed disclosure. No import of `bundles.ts`, `errata.ts` or `retention.ts`.

**Evidence (chain).** Import block `reports.ts:1-26`.

**Impact.** `lat.md/season-workflows.md#Reports` says reports select evidence, but the selection ignores the three policies.

**Fix.** Add `policyChecks` to `SeasonReport` computed via the helpers and refuse to write on failure.

**Regression scenarios.** Positive: committed hashes → report writes. Negative: changed hash → policyChecks drift failure, write blocked.

---

## F5 — MEDIUM — V1 compares models to each other, not to a committed rules hash

**Finding.** `gates.ts#evaluateFairness:283-296` checks every model's `rulesHash === models[0].rulesHash`, so a whole bundle built under a new rule set passes V1. No `ValidityEvidence` field records a committed rules/scoring hash.

**Evidence (chain).** `ValidityEvidence.v1:152-155` has `committedSeedSetHash`, `models`; no rules hash outside models.

**Impact.** A rule change that affects all models is invisible to publication gates.

**Fix.** Add `committedRulesHash`/`committedScoringHash` to v1 evidence and require equality in `evaluateFairness`; feed from `requiresRerunForRuleChange`.

**Regression scenarios.** Positive: committed hash matches all models → V1 pass. Negative: bump committed hash → V1 fail.

---

## F6 — MEDIUM — `--collect`/`--self-check` surface no drift or replacement evidence

**Finding.** `scripts/validity-gates.ts#runCollection:364-387` and `#runSelfCheck:178-244` emit exploits/dominance/security/calibration/archive evidence only; no drift or retention field. `validity-gates --collect` therefore cannot show a specific drift/replacement violation as a nonzero-exit gate.

**Evidence (chain).** `output` object at `:376-387` contains `evidence, report, verifierResults, verifiersSatisfied, publishable, missing, baselineGate`.

**Impact.** The agent's primary scripted surface cannot observe these policies.

**Fix.** Add `policyChecks` to both outputs and a V12 gate in `gates.ts`.

**Regression scenarios.** Positive: clean policies → default output with `policyChecks` all true. Negative: stale manifest → `missing` includes V12 and exit 1.

---

## F7 — LOW — E3 reporting correction is the only live errata path, and it is unrestricted by rerun policy

**Finding.** `errata.ts#recomputeReportingErratum:41-51` and `recoverPlantedReportingBug:119-133` are the only errata helpers with tests; `ERRATA_REGISTER` is empty (`:18`). They allow correction from saved score components without a rerun by design (E3), but nothing distinguishes an E3 reporting bug from a rule change before applying it.

**Evidence (chain).** `ERRATA_VERSION_POLICY.correctionKinds:23-28`; tests only.

**Impact.** A rule change misclassified as E3 could be "corrected" in place instead of triggering new runs.

**Fix.** Require an explicit `kind:'E3'` plus a validation that `changedRules.length === 0` inside `recomputeReportingErratum`, throwing otherwise.

**Regression scenarios.** Positive: E3 with no rule changes → correction accepted. Negative: E3 plus changed rules → throws, rerun required.
