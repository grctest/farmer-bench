# Stage 9 — NAV, write-down and scoring (`culvert`)

Verdict **Partially functional** (one dead pricer). Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**

| Gate | Source | Result |
|---|---|---|
| Live pricer | `scoring-nav-helpers.ts#infrastructureAssetNavValueCents:35-48`, called `scoring.ts:557` | Pass |
| Single write-down | condition × 100,000c basis minus one `repairCostCents` step when failed | Pass |
| Divergent helper | `infrastructure-service.ts#infrastructureAssetNavCents:306-312` no value caller | Fail (CUL-08) |
| Restore | repair → condition 100 → bucket recovers | Pass |

**Complete trace**: read-only NAV tools → no handler mutation → scoring reads persisted assets at night close/terminal state → `assertNavBreakdownReconciles` and `assertStateInvariants` validate → `get_nav_breakdown` publishes the signed bucket in both bases → ledger cash/debt unaffected by the mark itself; failed asset reduces NAV once, repair restores it. Exact symbols: `infrastructureAssetNavValueCents`, `computeNav`, `computeDetailedNav`, `infrastructureAssetNavCents`, `scoring.ts:555-564,626,725`. Registration asymmetry is CUL-06.

**Finding**: CUL-08 (Low). Power-continuity bucket has no producer and is not credited.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructureAssetNavCents -> scoring-nav-helpers.ts#infrastructureAssetNavValueCents`, `computeNav`. No dispatcher probe, live provider, `bun test` or full suite was run.
