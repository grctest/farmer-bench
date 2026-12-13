# Stage 8 - NAV and asset treatment

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## What NAV counts

`computeNav` / `computeDetailedNav` (`engine/scoring.ts`) count:
- the flower cooler as a registered infrastructure asset through
  `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` (registration cost, persisted
  condition, one failure/repair write-down) - once; FBE-05 resolved;
- inventory lots at their recorded value (flower bunches included) through the inventory
  bucket;
- cash and receivables at par, obligations as liabilities.

`navAssetTotalCents` / `navLiabilityTotalCents` are reconciled by `reconcileNavBreakdown`
and `assertNavBreakdownReconciles`. `scoreFarmRun` returns both holding and forced bases,
with `FORCED_LIQUIDATION_HAIRCUTS` for growing crops.

## Double-count check

The budget's `marginCents` is a management report, not a NAV bucket; it is not added to NAV. The cooler capital appears in the budget cost pool and in NAV as an asset, but NAV does not sum the budget, so proceeds are not double counted. The cull downgrade changes lot grade but not `valueCents`, so NAV keeps the pre-cull inventory value until disposal - a valuation inconsistency tied to FBE-10.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Cooler counted once | `computeNav`; `infrastructureAssetNavValueCents` | source-verified |
| NAV breakdown reconciles | `reconcileNavBreakdown`, `assertNavBreakdownReconciles` | source-verified |
| Cull keeps book value | `#settleFloristDemand` inventory map | source-verified |

## Verdict

Partially functional: NAV is single-counted and reconciled, but cull inventory carries stale book value.
