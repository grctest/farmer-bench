# Stage 9 — NAV, write-down and scoring (`field_entrance`)

**Verdict: Partially functional** (one dead pricer). Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**: live pricer `scoring-nav-helpers.ts#infrastructureAssetNavValueCents:35-48` called at `scoring.ts:557`: Pass. Single write-down condition × 100,000c minus one `repairCostCents` step when failed: Pass. Divergent helper `infrastructure-service.ts#infrastructureAssetNavCents:306-312`: Fail (FENT-08). Repair restores bucket: Pass.

**Complete trace**: read-only NAV tools → no mutation → scoring reads persisted assets at night close/terminal → `assertNavBreakdownReconciles`/`assertStateInvariants` validate → `get_nav_breakdown` publishes the signed bucket in both bases → cash/debt unaffected by the mark; failed asset reduces NAV once, repair restores it. Exact symbols: `infrastructureAssetNavValueCents`, `computeNav`, `computeDetailedNav`, `infrastructureAssetNavCents`, `scoring.ts:555-564,626,725`. Registration asymmetry is FENT-06; power bucket has no producer and is not credited.

**Finding**: FENT-08 (Low).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructureAssetNavCents -> scoring-nav-helpers.ts#infrastructureAssetNavValueCents`, `computeNav`. No dispatcher probe, live provider, `bun test` or full suite was run.
