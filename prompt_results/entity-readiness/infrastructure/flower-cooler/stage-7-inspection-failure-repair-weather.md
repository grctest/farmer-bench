# Stage 7 — Inspection, failure, repair and weather (flower cooler)

**Intent.** The cooler runs on live inspection/Night/repair and weather damage ticks; failure blocks work and spoils bunches faster.

| Gate | Current source | Result |
|---|---|---|
| Lifecycle helpers | `inspectInfrastructureAsset`, `advanceInfrastructureNight`, `repairInfrastructureAsset`, `clearLinkedStorageFailure` are live for registered kinds | Pass generically |
| Cooler applicability | no `flower_cooler` kind, so none of these touch a cooler | Fail (F-C1/F-C5) |
| Weather | `applyStructureWeatherDamage`/`applyFloodAssetExposure` reach structures/registered assets; no cooler asset to damage | Fail (F-C5) |
| Failure consequences | `failedInfrastructureKinds`/`infrastructureBlocksField` have no cooler kind; spoilage factor is bin/silo only | Fail (F-C5) |

**Evidence matrix:** lifecycle helpers [source-verified Pass generic]; no cooler kind [source-verified F-C1]; weather/spoilage scope [source-verified F-C5].

**Findings:** F-C1 (Critical), F-C5 (Medium). **Regression:** + (post-fix) damaged cooler blocks work and spoils bunches faster; - rejection non-destructive, repair clears damage only at full condition.
