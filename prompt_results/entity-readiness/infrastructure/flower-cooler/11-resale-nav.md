# 11 — Resale and NAV

**Verdict:** Fully functional (source-verified).

## Evidence matrix

| Gate | Detail | Symbol / file | Class |
|---|---|---|---|
| Condition pricing | `resaleValueAtCondition` / `applyStructureConditionWrite` scale the full-condition basis by condition/100 (integer cents) | `machinery.ts#resaleValueAtCondition` (493), `#applyStructureConditionWrite` (527) | source-verified |
| Single count | `computeNav` prices `structures` from `structureNavBasisCents`; linked infrastructure assets are excluded from `unlinkedInfrastructureAssetNavCents` so the cooler is counted **once** | `scoring.ts` (865-900) | source-verified |
| Detailed NAV | `computeDetailedNav` wraps `computeNav` (same buckets + zone/lot/head lines) | `scoring.ts#computeDetailedNav` (2045) | source-verified |
| Cost basis | build stamps `costBasisCents` = min(cost, spec resale) = 400,000; the sale quote is capped at recorded cost | `infrastructure-assets.ts#structureRecordedSaleBasisCents` (654), `structureRecordedCostBasisCents` | source-verified |
| Sale/auction | `sell_structure` (order 46.6) refuses while inventory is held (`structureInUse`), nets `auctionSettlement` (3 % commission, 15,000 c transport) and books balanced entries; removes the structure and the linked asset reference | `structures.ts` `sell_structure`; `registry/structures.ts#structureInUse` | source-verified |
| No double count | the structure basis is in `structures`; the linked asset is excluded; proceeds post once to cash | `scoring.ts` (866-896) | source-verified |
| Disposal | `dispose_infrastructure_asset` refuses when a structure links; after `sell_structure` it drops the asset with no cash | `registry/infrastructure.ts` (1249) | source-verified |
| Invariants | `assertStructures` bounds capacity/condition/setpoint; `assertInfrastructureState` bounds id/kind/dueDay/repair; `assertStateInvariants` runs both at the commit boundary | `state/invariants.ts` (888-925, 226), `infrastructure-assets.ts` (3230) | source-verified |
| Opening NAV | a freshly built cooler moves cash −400,000 and structures +400,000, so opening-to-terminal difference is zero from construction alone | `scoreFarmRun` (1408) | source-verified |

## Trace

- **Effective:** storm/flood damage lowers condition and `resaleValueCents` simultaneously through the same write, so NAV falls with damage and recovers on repair.
- **Settled:** `sell_structure` credits cash and balances `structures` to the booked basis; a gain/loss entry covers the gap.
- **Durable:** condition and setpoints survive tick/phase/year boundaries (structure state is not cleared at year boundary).
- **Observable:** `observation.flowerCooler.conditionPct` and `get_nav_breakdown` buckets expose the value.

## Gaps

- None at source level. The only caveat is that NAV inclusion does not prove the cooler is profitable (13).
