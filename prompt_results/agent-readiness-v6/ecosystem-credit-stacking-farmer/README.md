# Ecosystem-credit stacking farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support is mostly present: all three catalog programs load with distinct practice strings, state-bound evidence gates the live verify tool, settlement posts cash once, clawback and NAV have live callers, and in-season enrollment is exposed. Two integrity defects remain: every distinct practice maps to the same `plant` evidence action, so one agent action can substantiate all three programs, and evidence records drop their dates so a prior-year log entry can back a current-year claim. Economic viability is not verifiable from source alone; no fixed-seed season was run.

## Scope

One narrow strategy over a 365-day horizon: enroll eligible land in carbon, water-quality and biodiversity credit programs, perform a practice, verify credits, settle once, honor permanence clawback, and re-enroll next season — with no certification premium and no crop-processing branch.

## Method and evidence

- Source-only audit of `src/farmbench` (local mirror), non-test `lat.md/` docs, root `README.md` and `CHANGELOG.md`. Traced `TOOL_REGISTRY` → schemas → availability → dispatcher → handlers → engine → Night → observation → ledger/NAV → invariants.
- No seed/ruleset/opening/horizon committed for a run; no `bun test`, check chain, CLI, dispatcher probe or live model. Runtime behaviour is **not re-probed**.
- Evidence labels: **source-verified** for current-source traces; **committed-artifact** for design docs. No **runtime-probed** claim. Prior audits were not used as authority.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Practice mapping | Partially functional | [stage-1-practice-mapping.md](stage-1-practice-mapping.md) |
| 2 | Evidence authority | Partially functional | [stage-2-evidence-authority.md](stage-2-evidence-authority.md) |
| 3 | Single payment | Fully supported by source | [stage-3-single-payment.md](stage-3-single-payment.md) |
| 4 | Permanence | Fully supported by source | [stage-4-permanence.md](stage-4-permanence.md) |
| 5 | Reachability | Fully supported by source | [stage-5-reachability.md](stage-5-reachability.md) |

## Top open issues

1. **F101-01 (High)** — `src/farmbench/engine/verification.ts#requiredActionsForPractice` maps `cover_crop`, `nutrient_management` and `habitat_strip` all to `['plant']`, so one agent-filed plant action can substantiate three distinct program records and earn three credits.
2. **F101-02 (Medium)** — `src/farmbench/engine/verification.ts#PracticeEvidenceRecord` drops `yearIndex`/`day`; `evaluatePracticeEvidence` has no clock, so a stale operations-log entry can back a later-year credit verification.
3. **F101-03 (Low)** — `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsForYear` calls `ecosystemEvidenceValid` without `state` (shape-only); safe on the live path because `verifyEcosystemCreditsFromState` pre-checks, but a latent hand-built-evidence seam for any other caller.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
