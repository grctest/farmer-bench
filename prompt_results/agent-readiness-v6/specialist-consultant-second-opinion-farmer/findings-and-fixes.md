# Findings and fixes — the specialist-consultant second-opinion farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **Resolved:** single consultation registry entry with action/alias schemas; `contractReviewBlock`/`unionRepLabourBlock` consumed in live sale/payroll handlers; caller-forged fee/reply rejected; per-specialist caps and brief grading live.

## Still open

### F111-01 — Medium — second opinion is single-source clearance, not reconciliation

**source-verified.** `resolveSecondOpinion` (`engine/consultation.ts:1003`) is gated to `(agronomist,crop)` or `(nutritionist,nutrition)` with an existing suggestion and no prior second opinion, and derives confidence from one `extension_bulletin` source plus a seeded draw (verified). It does not reconcile two paid replies from published confidence bands.

**Fix (exact symbol):** generalize `src/farmbench/engine/consultation.ts#resolveSecondOpinion` to take a second paid reply id, reconcile both persisted suggestions, and record both sources; keep the single-source clearance as a backward-compatible case.

**Positive regression:** book two conflicting crop consults; assert resolved confidence reflects both persisted replies; **Negative regression:** book a single consult; assert no two-reply reconciliation and the existing clearance still works.

### F111-02 — Low — request_consultation alias not provider-visible

**source-verified.** `request_consultation` is a redirect alias only (`consultation.ts#CONSULTATION_TOOL_ALIASES:31`); a source-wide check finds it absent from `exportToolSchemas`, so a provider discovering tools from schemas cannot see the documented name (`tools/registry.ts#findTool` still resolves it).

**Fix (exact symbol):** add `request_consultation` as a provider-visible alias in `src/farmbench/tools/registry.ts#exportToolSchemas`, or remove it and document `manage_consultation` as the single public name.

**Positive regression:** export tool schemas; assert the name is either present with a complete schema or absent consistently; **Negative regression:** dispatch `request_consultation` via `findTool`; assert it still reaches the handler.

