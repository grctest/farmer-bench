# Verification — ecosystem-credit stacking farmer

## Method

Source-only re-derivation from direct reads of `src/` and `lat.md/` at current HEAD `b170effb` (2026-11-28). Design docs: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus `marketing-channels.md#Ecosystem markets`, `agent-readiness.md#Certified and ecosystem-services farmer`, `entity-readiness-implementation.md#Finance, certification and program authority fixes`, `enterprise-economics.md#Ancillary income`, `agent-readiness.md#Counterfactual lens coverage`. No `plans/`, `deferred/`, tests or `.cache` as authority.

## Evidence classes applied

| Class | Used for |
|---|---|
| source-verified | All stage traces, F101-01/02/03 and resolved-status re-checks. |
| committed-artifact | `lat.md` program-authority claims; catalog practices in `programs.json`. |
| runtime-probed | **None** — no authorized dispatcher probe. |
| historical | Earlier v6 folder, leads only. |

## Recorded persona parameters

Seed `3`, ruleset `standard`, opening `default crop farm`, horizon `365 days (yearIndex 0)`. No `bun test`, full check chain, live model or fixed-seed season run.

## Direct source chain establishing F101-01

1. `programs.json` defines three practices: `cover_crop`, `nutrient_management`, `habitat_strip`.
2. `ecosystemPracticeEligible:89` keeps them distinct **at enrollment** (`program.practice === practice`).
3. `requiredActionsForPractice:203-208` returns `['plant']` for all three at **verification**.
4. `ecosystemFieldPracticeEligible:211` calls `evaluatePracticeEvidence` with those required actions and any agent-filed `plant` entry on the field (`:235-241`).
5. `verifyEcosystemCreditsFromState:336-388` has no cross-program/per-year distinction beyond `lastVerificationYearIndex`. Therefore one filed action can verify all three programs. This is a source-level authority collapse, not a runtime inference.

## Re-check of prior findings

| Prior item | Current status | Basis | Evidence |
|---|---|---|---|
| One action → three credits | **Open as F101-01** | mapping comparison `:203-208` | source-verified |
| Stale evidence | **Open as F101-02** | `PracticeEvidenceRecord:563-567` | source-verified |
| Shape-only helper | **Open as F101-03** | `verifyEcosystemCreditsForYear:303` | source-verified |
| Program authority fixes | **Resolved** | `entity-readiness-implementation.md` + source | source + committed-artifact |

## Limits

Source reasoning establishes the integrity defects and the wired payment/permanence mechanics; it cannot prove a dispatcher path succeeds, that credits settle, or that the stack is profitable. **Economic verdict: Not verifiable.**

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `requiredActionsForPractice`, `verifyEcosystemCreditsFromState`, `certificationEvidenceCorroborated`, `recordLoanDefaultConsequences`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
