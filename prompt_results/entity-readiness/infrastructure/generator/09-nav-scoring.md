# Stage 9: NAV, write-down and scoring

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_nav_breakdown` and NAV buckets are provider-visible |
| Reachable | PASS | NAV computed on every season/scoring pass |
| Executed | PASS | infrastructure NAV helper folded into `structures` in both bases |
| Effective | PASS | failed generator reduces NAV once via condition + repair write-down; repair restores it |
| Observable and recoverable | PASS | `infrastructureAssetNavCents` audit bucket disclosed, neutral when absent |
| Settled and durable | PASS | reconciliation asserts parts sum to whole; invariants survive tick/year boundary |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace (source-verified)

- **Public tool / action.** `get_nav_breakdown` (observability.ts) reads `computeDetailedNav`/`reconcileNavBreakdown`; `get_infrastructure_status`/`get_power_status` provide the underlying asset/power state.
- **Registration / availability predicate.** NAV is engine-owned; no tool predicate.
- **Handler / engine mutation.** `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents` (27–40): each asset contributes `max(0, round(basis × condition/100) − round(failed ? repairCostCents : 0))`, where `basis = infrastructureRegistrationCostCents(kind)` (100,000c for generator). Absent seam is exactly 0.
- **NAV integration.** `src/farmbench/engine/scoring.ts#collectRawSums` computes the same helper once (788), adds it into `structures` (790–796) and repeats it as the audit bucket `infrastructureAssetNavCents` (858); `#computeNav` (1032) and `#computeDetailedNav` (1922) both consume the collected sums, so both holding and forced bases carry it. `#reconcileNavBreakdown`/`#assertNavBreakdownReconciles` keep parts summing to the whole.
- **Single-authority structure write-down.** `infrastructure-assets.ts#applyStructureWeatherDamage` (1307–1447) writes structure condition and resale together via `applyStructureConditionWrite`; `scoring.ts#structureNavBasisCents` (431–437) prices `fullResaleValueCents`, `#structureWriteDownCents` (440–458) applies exactly one write-down (`resale − full`), and `#environmentalQualityBreakdown` (569–755) adds the signed structure-condition delta. This is documented in `lat.md/scoring.md#Single-authority valuation adjustments` and is **structure-side**; the generator (an infrastructure asset, not a `structures[]` entry) is priced by `infrastructureAssetNavValueCents`, which is the single authority for its book value.
- **Spoilage reach (other assets, scope boundary).** `FAILED_BIN_SPOILAGE_STEP = 0.25` (infrastructure-assets.ts:1188) and `#failedStorageSpoilageFactor` (1203–1231) reach Night shrink (`market-system.ts:631`) and the storage gate (`storage.ts:2435`) for linked bin/silo/flower coolers. These are not generator-owned; noted only because the prompt asks to confirm the sale side.
- **Power continuity bucket (opt-in).** `scoring.ts#environmentalQualityBreakdown:680–687` reads `extendedSystems.power.availabilityFactor` (default 1 = neutral) and writes down `automationCapitalCents(state) × (1 − availability)`. The producer is `power-system.ts#applyPowerAvailabilityBucket` (217–230), which writes the factor **only when `powerAvailabilityBucketEnabled(state.runConfig)`** is true; `derivePowerAvailabilityFactor` (193–213) derives it from generator coverage/endurance. `assertPowerAvailabilityParity` (invariants-extra.ts:446–463) checks producer/consumer agreement on opt-in runs. Confirmed consumer before crediting it (scope guardrail): the default standard run leaves this bucket neutral; the failed generator still reduces NAV through `infrastructureAssetNavValueCents`. Committed-artifact: `lat.md/scoring.md#Bucket producers and basis labels` records a −2,500,000c write-down with the flag on and one `auto_feeder`; no runtime re-probe here.
- **Persisted state and invariants.** NAV is derived from persisted state each call; `assertStateInvariants` and NAV reconciliation keep the books consistent across ticks and year boundaries.

## Entity-specific checks

- A failed generator reduces NAV once: condition falls (e.g. 100 → 85 on a newly failed inspection) and the `failed` write-down subtracts `repairCostCents` (15,000c) once. Repair sets condition 100 and `failed:false`, restoring the full basis; no double count because the same helper prices both.
- No `assetNavCents` wrapper duplicates the structure/generator write-down (documented in `lat.md/scoring.md`). Source-verified.
- Economic interpretation (profit) is separate and not established by NAV mechanics alone.

## Findings

- No stage-specific finding.

Back to the [pack index](README.md).
