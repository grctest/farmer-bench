# 9. NAV, write-down and scoring

## Scope

Verify `computeNav` / `computeDetailedNav` price the generator asset once, the write-down comes
from persisted condition and the failed flag, a repair restores it, `FAILED_BIN_SPOILAGE_STEP`
and `failedStorageSpoilageFactor` reach the sale side, and the opt-in power-continuity bucket has
a live consumer.

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Generator asset priced in NAV | `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents` via `src/farmbench/engine/scoring.ts#collectRawSums` | pass | source-verified |
| Basis = registration cost | `asset.registrationCostCents ?? infrastructureRegistrationCostCents(asset.kind)` (generator 100,000c) | pass | source-verified |
| Condition write-down | `Math.max(0, round(basis × condition/100) − round(failed ? repairCostCents : 0))` | pass | source-verified |
| One failure write-down | failed subtracts `repairCostCents` once; no duplicate `resaleValueCents` book for infrastructure | pass | source-verified |
| Repair restores NAV | condition 100, failed false → basis × 1, no haircut; cash down by `repairCostCents` | pass | source-verified |
| No double counting inside `structures` | `collectRawSums` excludes assets linked to structures from `unlinkedInfrastructureAssetNavCents`, while `infrastructureAssetNavCents` is exposed as an audit sub-bucket | pass | source-verified |
| Detailed NAV includes the bucket | `src/farmbench/engine/scoring.ts#computeDetailedNav` (line ~1101) | pass | source-verified |
| Single-authority weather write-down | `applyStructureWeatherDamage` writes structure condition/resale; for infrastructure the persisted condition is the single input to NAV | pass | source-verified |
| Storm damage reduces NAV | condition drop × basis via `infrastructureAssetNavValueCents` | pass | source-verified |
| `FAILED_BIN_SPOILAGE_STEP = 0.25` | `src/farmbench/engine/infrastructure-assets.ts#FAILED_BIN_SPOILAGE_STEP` | pass | source-verified |
| Spoilage reaches sale side | `failedStorageSpoilageFactor` used; sale-side shrink in `src/farmbench/engine/market-system.ts` and `src/farmbench/engine/crop-quality.ts` | pass | source-verified |
| Power-continuity bucket consumer | `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (line ~713) uses `power.availabilityFactor`, opt-in only | pass | source-verified |
| Bucket freshness on repair | bucket not recomputed by infrastructure mutations | **gap (F-GEN-02)** | source-verified |

## End-to-end trace

- **Public tools/actions:** `get_nav_breakdown` (and `get_observation`'s NAV) read the computed
  breakdown; `repair_infrastructure_asset` / `register_infrastructure_asset` mutate the inputs.
- **Availability predicate:** read tools are always registered; the post-repair bucket refresh is
  the missing step.
- **Handler / engine mutation:** none for NAV; `computeNav` is a pure read of state.
- **Scheduler/Night caller:** `scoring` is a reporting system in `runTick`; it runs after finance.
- **Persisted state and invariants:** NAV is computed each read; `extendedSystems.power.availabilityFactor`
  is persisted only under `runConfig.enablePowerAvailabilityBucket` and guarded by
  `assertPowerAvailabilityParity`.
- **Observation / alert:** `get_nav_breakdown` publishes the reconciliation; the audit bucket
  `infrastructureAssetNavCents` appears in the list of NAV components.
- **Ledger / NAV settlement:** registration posts `structures` debit / `cash` credit; repair posts
  `repairs` debit / `cash` credit; the NAV change is therefore paired with real cash. Fuel burn on
  outage nights posts `utilities`/`cash`.
- **Repeatability:** `navAssetTotalCents` / `navLiabilityTotalCents` exclude duplicate audit
  buckets; `reconcileNavBreakdown` verifies the parts sum once.

## Source-derived arithmetic (generator)

| State | Basis (c) | Condition | Failed | Repair cost (c) | NAV contribution (c) |
|---|---|---|---|---|---|
| Registered healthy | 100,000 | 100% | false | 15,000 | 100,000 |
| Inspection-damaged, failed (condition 85) | 100,000 | 85% | true | 15,000 | 85,000 − 15,000 = 70,000 |
| Storm from 100% to 60% | 100,000 | 60% | false | 15,000 | 60,000 |
| Repaired | 100,000 | 100% | false | 15,000 | 100,000 (cash −15,000) |

The write-down is single-authored: condition is the only valuation input for the asset (there is no
copied `resaleValueCents`), and `failed` adds the one repair-cost step. The `powerContinuityCents`
bucket is a separate, opt-in valuation of `automationCapitalCents` that becomes 0 during an outage
when `derivePowerAvailabilityFactor` is 0; it is live but only when enabled.

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass |
| Reachable | pass |
| Executed | pass |
| Effective | pass |
| Observable/recoverable | pass for the audit bucket |
| Settled/durable | pass — single cash posting and recomputed NAV |
| Repeatable/economical | **partial** — `availabilityFactor` can remain stale on repair (opt-in) |

## Status

**Partially functional.** NAV pricing and the single write-down are correct; the opt-in power
continuity bucket can go stale after a generator repair (F-GEN-02).

**Evidence class:** `source-verified`. **Runtime probe:** none.
