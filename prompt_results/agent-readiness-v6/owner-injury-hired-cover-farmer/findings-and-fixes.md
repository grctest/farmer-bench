# Findings and fixes — the owner-injury hired-cover farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **Resolved:** owner wellbeing/injury Night pass wired (`labor-system.ts#advanceOwnerWellbeingTick`, `#rollOwnerInjury`); owner-death terminal condition consumed by facade/operations; payroll Night order and insolvency path wired.

## Still open

### F107-01 — High — coverage obligation bridge has no caller

**source-verified.** `requiredHiredCoverageShare` (`engine/owner-lifecycle.ts:165`) computes missing owner hours but a source-wide check finds no caller (definition only, verified). No handler or Night system turns injury into a visible hiring obligation, deadline or enabling tool, so the owner-capacity → labour → payroll → solvency chain has a silent gap.

**Fix (exact symbol):** call `requiredHiredCoverageShare` from `src/farmbench/engine/owner-lifecycle.ts#advanceOwnerIllnessNight` (or `ownerWorkOutcome`) and persist a coverage-share notice with `enablingTool:'hire_contractor'`.

**Positive regression:** roll a seeded injury removing 50% of owner hours; assert a coverage obligation with the exact missing-hour share and a named hiring tool; **Negative regression:** with no injury, assert no coverage obligation is published (neutral).

