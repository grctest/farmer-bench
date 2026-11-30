# Verification — owner-injury hired-cover farmer

## Method

Source-only re-derivation from direct reads of `src/` and `lat.md/` at HEAD `b170eff` (2026-11-28). Design docs: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus `community-welfare.md#Owner wellbeing`/`#Owner work capacity`, `machinery-labor.md#Hiring, morale, and comp`, `finance.md#Obligations, tax, and bankruptcy`/`#Credit and debt`. No `plans/`, `deferred/`, tests or `.cache` as authority.

## Evidence classes applied

| Class | Used for |
|---|---|
| source-verified | All stage traces, F107-01 and checked non-findings. |
| committed-artifact | `lat.md` closure notes. |
| runtime-probed | **None** — no authorized dispatcher probe. |
| historical | Earlier audit folders, leads only. |

## Recorded persona parameters

Seed `7`, ruleset `standard`, opening `default crop farm with owner operator and hired hands available`, horizon `365 days (yearIndex 0)`. No `bun test`, full check chain, live model or fixed-seed season run.

## Source-level checks establishing F107-01

- `owner-lifecycle.ts:164-169` defines `requiredHiredCoverageShare`; a source-wide search finds only the definition (no callers).
- Owner-hour reduction is live via `ownerWorkOutcome` (`labor.ts:573`, callers `labor-system.ts:397,416`), but it does not call the coverage helper.
- No notice, alert or observation field derives a coverage share; the documented "forces hired coverage" effect has no persisted consequence.

## Limits

Source reasoning establishes the dead helper and the live injury/payroll/terminal paths; it cannot prove a seeded injury occurs at runtime, that hiring keeps the farm solvent, or that death terminates without a harness fault under a live fixed seed. Economic verdict: **Not verifiable**.

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `advanceOwnerWellbeingTick`, `rollOwnerInjury`, `requiredHiredCoverageShare` (0 callers), `ownerWorkOutcome`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
