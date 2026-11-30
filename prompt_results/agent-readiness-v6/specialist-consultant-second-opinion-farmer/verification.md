# Verification — specialist-consultant second-opinion farmer

## Method

Source-only re-derivation from direct reads of `src/` and `lat.md/` at HEAD `b170eff` (2026-11-28). Design docs: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus `information-programs.md#Professional consultations`/`#Advice and rumours`, `compliance-trade.md#Employment compliance and PPE`, `marketing-channels.md#Specialty contracts`. No `plans/`, `deferred/`, tests or `.cache` as authority.

## Evidence classes applied

| Class | Used for |
|---|---|
| source-verified | All stage traces, F111-01, F111-02 and checked non-findings. |
| committed-artifact | `lat.md` closure notes. |
| runtime-probed | **None** — no authorized dispatcher probe. |
| historical | Earlier audit folders, leads only. |

## Recorded persona parameters

Seed `7`, ruleset `standard`, opening `default crop farm with cash for consultations`, horizon `365 days (yearIndex 0)`. No `bun test`, full check chain, live model or fixed-seed season run.

## Source-level checks establishing findings

- F111-01: `resolveSecondOpinion` precondition at `consultation.ts:949-955` limits it to agronomist/crop; `adviceSource('extension_bulletin')` + one `uniform` draw at `:957-972`; no two-reply reconciliation caller exists.
- F111-02: `CONSULTATION_TOOL_ALIASES` (`consultation.ts:29`) is consumed only by `registry.ts#findTool:676`; `exportToolSchemas:807` maps `nonPlaceholderTools()` which contains `manage_consultation` but not the alias.

## Limits

Source reasoning establishes both findings and the live sale/payroll gates; it cannot prove a seeded advice-driven run pays back or that a second opinion produces a correct decision at runtime. Economic verdict: **Not verifiable**.

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `resolveSecondOpinion`, `CONSULTATION_TOOL_ALIASES`, `exportToolSchemas`, `contractReviewBlock`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
