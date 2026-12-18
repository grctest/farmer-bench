# Stage 9 — NAV, write-down and scoring

**Stage verdict: Fully functional**

**Entity:** one `fence`. **Seed / ruleset / opening / horizon:** `fence-audit-140` / `standard` / `standard` / 365 days. All rows **source-verified**; constants are **committed-artifact**.

## Complete trace

| Item | Record |
|---|---|
| Public tool / exact schema | `get_nav_breakdown` (`observability` domain, phase `'*'`) publishes reconciled buckets including the audit sub-bucket; no tool supplies NAV inputs. |
| Registration / availability predicate | Read-only; NAV computed in the scoring pass and on snapshot reads. |
| Handler | `scoring.ts#computeDetailedNav` / `#computeNav`; `state/nav.ts#navFor` labels holding vs forced bases and runs totals through `assertSafeInteger`. |
| Engine mutation | `applyStructureWeatherDamage` (`infrastructure-assets.ts:1307`) is the single write-down authority: it lowers condition and resale together for fixed structures and lowers `conditionPct` for registered infrastructure assets; `failedAssetStamp` sets `failed`. No second pricing path for a fence. |
| Scheduler / Night caller | `scoring` is slot 15 of `CANONICAL_SYSTEM_ORDER` (`tick.ts:26–43`); scoring is a reporting pass. Night transfers set the failure state that scoring reads. |
| Persisted state / invariants | `asset.conditionPct`, `failed`, `repairCostCents`; `NavBreakdownSchema` optional audit fields `infrastructureAssetNavCents`, `manureFacilityNavCents`, `complianceLiabilityNavCents` with `additionalProperties:false`; `reconcileNavBreakdown` / `assertNavBreakdownReconciles` keep parts summing to whole. |
| Observation / alert | `get_nav_breakdown` basis labels (`NAV_BUCKET_BASES`, `navBasisLabels`); `infrastructureAssetNavCents` audit sub-bucket repeats the value already inside `structures` (no double count). |
| Ledger / NAV settlement | `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts:27–40`): `basis = infrastructureRegistrationCostCents(kind) = 100_000` for fence, times `conditionPct/100`, minus `repairCostCents` when `failed`; `Math.max(0, ...)`. `scoring.ts:788–796` adds it once to `structures`. Repair clears `failed`, so the write-down is restored once. Storage spoilage uses `FAILED_BIN_SPOILAGE_STEP = 0.25` (`infrastructure-assets.ts:1188`) via `failedStorageSpoilageFactor` (`:1203`) and `market-system.ts:631` on the sale side — bin/silo/cooler only, not fence (correct scope). |
| Exact source symbols | `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts:27`), `scoring.ts:788`, `applyStructureWeatherDamage` (`:1307`), `computeDetailedNav`, `assertNavBreakdownReconciles`, `FAILED_BIN_SPOILAGE_STEP` (`:1188`). |

## Evidence matrix

| Gate | Status | Evidence class | Source |
|---|---|---|---|
| Exposed | PASS — one pricer, one audit sub-bucket | source-verified | `scoring-nav-helpers.ts:27`, `NavBreakdownSchema` |
| Reachable | PASS — pricing invoked from `computeDetailedNav` on every scoring pass | source-verified | `scoring.ts:788` |
| Executed | PASS — condition × basis minus single failure write-down | source-verified | `scoring-nav-helpers.ts:28–39` |
| Effective | PASS — a failed fence reduces NAV once; repair restores it | source-verified | `failed` flag toggled by `repairInfrastructureAsset` |
| Observable / recoverable | PASS — NAV breakdown exposes the reconciled value and basis labels | source-verified | `navBasisLabels` |
| Settled / durable | PASS — optional bucket serialized under both bases; no double count | source-verified | `DualBasisNavSchema`, `scoring.ts:784–788` |
| Repeatable / economical | Technical PASS; profitability not re-probed | source-verified | — |

**Finding links:** none.
