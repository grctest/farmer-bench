# Stage 7 — Inspection, failure, repair and weather

Verdict: **Not functional** for the cooler. Inspection, Night failure rolls, repair and weather damage are fully live for registered infrastructure kinds; a `flower_cooler` kind is absent, so none of them can touch it.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail (entity) | Generic infrastructure tools exposed; no cooler kind |
| Reachable | Fail | No asset id to inspect or repair |
| Executed | Fail | Night/repair callers skip the absent kind |
| Effective | Fail | No cooler failure blocks work or accelerates spoilage |
| Observable and recoverable | Fail | No cooler failure notice or enabling tool |
| Settled and durable | Fail | No repair debit or condition restore |
| Repeatable and economical | Fail | No second weather season for the cooler |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Inspection is live | `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset:409` | Prices inspection, stamps year/day | source-verified |
| Night failure roll is live | `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight:1393` | Seeded failures with notices | source-verified |
| Repair is live | `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset:497` | Restores condition at published cost | source-verified |
| Linked failure clearing is live | `src/farmbench/engine/infrastructure-assets.ts#clearLinkedStorageFailure:469` | Clears storage-linked failure | source-verified |
| Weather damage is live | `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage:750` | Storm damage for known structures | source-verified |
| Flood protection is live | `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood:1069` | Flood protection for known assets | source-verified |
| Due-day service is live | `src/farmbench/engine/infrastructure-service.ts#infrastructureDueDay:36` | Published cadence per kind | source-verified |
| Spoilage derate is grain-only | `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor:699` | `grain_bin`/`silo` only | source-verified |
| Design intent names failure gates | `lat.md/land-water.md:55` | Failed assets block work and spoil grain | committed-artifact |

## Full trace

1. **Public tool/action + schema.** Generic inspection/repair tools; no cooler id.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no cooler predicate.
3. **Handler.** `inspectInfrastructureAsset:409`/`repairInfrastructureAsset:497` resolve known kinds only.
4. **Engine mutation.** No cooler condition or failure stamp.
5. **Scheduler / Night caller.** `advanceInfrastructureNight:1393` runs generically; no cooler to fail.
6. **Persisted state + invariants.** `assertInfrastructureState:1292` validates known kinds.
7. **Observation / alert.** `buildObservation:2280` has no cooler failure alert.
8. **Ledger / NAV settlement.** No cooler repair debit.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc row **committed-artifact**.

## Findings

FCOOL-07 and FCOOL-11 (High/Medium). Fix: register the kind in `INFRASTRUCTURE_ASSET_KINDS:133`, extend `failedStorageSpoilageFactor:699` to it, and verify that `infrastructureBlocksField:734` and weather callers reach the cooler. See `findings-and-fixes.md`.
