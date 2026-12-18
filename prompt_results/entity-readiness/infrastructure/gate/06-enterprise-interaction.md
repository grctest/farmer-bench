# Stage 6: Interaction with the enterprise it serves

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

Persona: seed `gate-audit-140`, ruleset `standard`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | condition-derived service helpers are exported and status-visible |
| Reachable | PASS | theft and pasture paths read the persisted gate state on every Night/assignment |
| Executed | PASS | `theftDeterrenceFactor` multiplies realized theft loss through `theftNight` |
| Effective | PARTIAL | gate failure changes cash through theft uplift; the advertised general field derate has no reader |
| Observable and recoverable | PASS | `get_security_status`, `get_infrastructure_status` and asset-watch expose the same factors |
| Settled and durable | PASS | theft loss posts once per event via ledger once-key; derate is recomputed from persisted state |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Live gate-condition consumer.** `src/farmbench/engine/farm-security.ts#infrastructureKindFactor` (via `infrastructure-service.ts#infrastructureKindFactor`) feeds `theftUpliftForKind` (line 86): `uplift × (1 − kindFactor)` with `THEFT_UPLIFT_BY_ASSET.gate = 0.2`. `theftExposureFactor` (101) multiplies across perimeter kinds, `theftDeterrenceFactor` (481) multiplies it in at line 521, and `src/farmbench/engine/finance/transfers-night.ts#theftNight` (210–212) multiplies the seeded 25,000/10,000/2,500c severity loss by that factor, capping the debit at cash and booking any uncovered remainder once. `src/farmbench/engine/finance-system.ts#createFinanceSystem` calls `theftNight` in the composer's transfers tail. This is a **live** read of gate condition that changes persisted cash — not merely a notice.
- **Pasture access.** `src/farmbench/engine/housing.ts#validatePastureAssignment` reads `failedInfrastructureKinds` (includes gate) and refuses assignment with `PASTURE_ASSET_FAILED` (stage 4).
- **Structure/storage-only seams (out of gate scope).** `src/farmbench/engine/infrastructure-assets.ts#structureProvidesService` is called only from `src/farmbench/tools/registry/housing.ts#...` (line 319) and `src/farmbench/tools/registry/machinery-logistics.ts#...` (line 1512) for barn/shed; `#failedStorageSpoilageFactor` is called by `src/farmbench/engine/market-system.ts#createMarketSystem` (line 631) and `src/farmbench/tools/registry/storage.ts#storageToolEntries` (2435) for a linked bin/silo/cooler. Neither consumes `gate`.
- **General field derate seam.** `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` (210) multiplies `infrastructureKindFactor` across the field's asset kinds (including gate); `#applyInfrastructureServiceDerates` (242) persists the result on `field.infrastructureServiceFactor`. **No settlement consumer reads that field** in `src/farmbench/` (only the writer and the drainage sibling `field.drainage.assetServiceFactor`, which `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` line 194 does read). Source-verified by exhaustive grep; corroborated by `ux_playwright/specs/plan-prompt/infra-01-ditch.e2e.ts` and `infra-02-culvert.e2e.ts`, which state the same gap (GT-02).
- **Not credited.** `extendedSystems.power.availabilityFactor` (`src/farmbench/engine/power-system.ts#derivePowerAvailabilityFactor`) is a power-domain bucket with no gate dependency; a gate is unpowered, so no power continuity value is credited here.
- **Observation.** `src/farmbench/engine/observe-views.ts` lines 2892–2893 publish `theftExposureFactor` and `theftDeterrenceFactor`; `get_security_status` and `get_infrastructure_status` publish the inputs.

## Entity-specific checks

- A live read of gate condition changes persisted cash via `theftNight` — source-verified. The operator note that theft is live is honored; the finding is not "theft missing".
- `structureProvidesService` and `failedStorageSpoilageFactor` do not consume gate — source-verified; recorded as fact, not assumed interaction.
- The persisted general derate has no consumer — source-verified (GT-02).
- A note on disclosed magnitude: `THEFT_UPLIFT_BY_ASSET.gate = 0.2` is multiplied by `(1 − kindFactor)`, so a fully failed gate realizes ~0.06 uplift, not 0.20; see verification.md note (not an open finding per the operator's current-notes guidance).

## Findings

- GT-02 (Medium) — persisted `field.infrastructureServiceFactor` has no settlement reader. See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
