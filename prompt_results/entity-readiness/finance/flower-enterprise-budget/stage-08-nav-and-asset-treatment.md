# Stage 08 — NAV and asset treatment

**Verdict: Partial — generic NAV live; no flower cooler/grading asset bucket.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `computeNav` / `computeDetailedNav` / `terminalNavAssessment` count cooler and grading line | `engine/scoring.ts#computeDetailedNav:540-740`, `#computeNav`, `#scoreFarmRun`; `engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents:35-48` | Structures and infrastructure assets are priced once by published basis/condition; `INFRASTRUCTURE_ASSET_KINDS` (`infrastructure-assets.ts:134-147`) contains **no flower cooler or grading line** | S |
| Growing repeat-cut flower cycles valued once | `engine/crop-valuation.ts:57-64` multiplies by remaining cuts from `stand.flowerCutting`; `FORCED_LIQUIDATION_HAIRCUTS` sole haircut authority (CA `scoring.md`) | Live and state-derived | S/CA |
| Receivables counted correctly | `scoring.ts:585,617`, `#deferredSaleClawbackCents` (CA) | Deferred receivables discounted; no double count of asset and proceeds | S/CA |

## Complete trace

- **Handler / engine mutation**: none in scoring (read-only aggregation).
- **Night / settlement caller**: `season/attempt.ts#terminalSettlementPosting` on forced-liquidation basis only (CA `scoring.md`).
- **Persisted state / invariants**: `NavBreakdownSchema` optional audit buckets (`runner/results.ts:97`); `assertNavBreakdownReconciles`.
- **Observation / alert**: `get_nav_breakdown` (observability domain).
- **Ledger / NAV**: cash and inventory included once; enterprise margin is not a NAV bucket (by design).
- **Finding FBE-05 (Medium)**: if the flower cooler/grading line is an owned asset, add a kind to `INFRASTRUCTURE_ASSET_KINDS`, a registration cost basis in `infrastructure-service.ts#infrastructureRegistrationCostCents` and a service derate in `INFRASTRUCTURE_SERVICE_DERATES`; otherwise record explicitly that the enterprise rents capacity and has no asset bucket.
- **Evidence class**: S/CA; no runtime probe.
