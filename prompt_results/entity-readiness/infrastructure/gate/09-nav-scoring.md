# Stage 9: NAV, write-down and scoring

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

Persona: seed `gate-audit-140`, ruleset `standard`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | NAV bucket published in `NavBreakdown` and `get_nav_breakdown` |
| Reachable | PASS | `computeNav`/`computeDetailedNav` run every tick and at terminal scoring |
| Executed | PASS | `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` is the single pricer |
| Effective | PASS | condition and failed stamp write NAV down once; repair restores it |
| Observable and recoverable | PASS | `infrastructureAssetNavCents` audit sub-bucket plus `get_infrastructure_status` |
| Settled and durable | PASS | reconciliation keeps bucket sums; invariants hold after the tick |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Single pricer.** `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents` reduces all registered assets: `basis = infrastructureRegistrationCostCents(kind)` (100,000c for gate), `condition = bounded(conditionPct, 0, 100, 100)/100`, `writeDown = failed ? repairCostCents : 0` (15,000c for gate), value `max(0, round(basis×condition) − round(writeDown))`. At registration (condition 100, not failed) this is 100,000c — exactly the `structures` debit posted by the register handler, so no cash/NAV asymmetry (resolved prior item).
- **Aggregation.** `src/farmbench/engine/scoring.ts#computeDetailedNav` lines 788–796 adds `infrastructureAssetNavCents` once into `structures` and also exposes it as the named sub-bucket (line 858); `reconcileNavBreakdown`/`assertNavBreakdownReconciles` keep the parts summing to the whole. `src/farmbench/engine/infrastructure-service.ts#infrastructureAssetNavCents` (336) delegates to the same pricer (resolved prior item).
- **Write-down authority.** For fixed *structures*, `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` writes condition and resale together (single-authority write-down, per `lat.md/scoring.md#Single-authority valuation adjustments`). For registered infrastructure assets such as gate, condition is owned by inspection/Night/flood damage and flood/storm helpers; NAV reads that persisted condition exactly once through the pricer above. No second `assetNavCents` wrapper exists.
- **Failure step.** A newly failed gate at condition 85 (100−15) gives `100,000×0.85 − 15,000 = 70,000c`, a 30,000c write-down from 100,000c, restored to 100,000c by repair. This is source-derived arithmetic, not a runtime observation.
- **Spoilage seam.** `FAILED_BIN_SPOILAGE_STEP = 0.25` and `failedStorageSpoilageFactor` reach the sale/night-shrink side through `src/farmbench/engine/market-system.ts#createMarketSystem` (631) and `src/farmbench/tools/registry/storage.ts#storageToolEntries` (2435) for linked bin/silo/cooler only; a gate is not a storage asset, so no spoilage is credited to it (scope guardrail).
- **Invariants.** `src/farmbench/engine/state/invariants.ts#assertStateInvariants` calls `assertInfrastructureState` and the NAV reconciliation; `src/farmbench/engine/state/nav.ts#navFor` tags bases and asserts safe integers.

## Entity-specific checks

- Failed gate reduces NAV exactly once (condition term plus one failure write-down) and is restored on repair — source-verified.
- Structure write-down authority is `applyStructureWeatherDamage`; the gate's own condition changes are priced once by the shared pricer — source-verified.
- Both NAV bases carry the sub-bucket; no double count — source-verified.
- No fixed-seed 365-day run was executed, so the terminal NAV delta for gate is arithmetic only.

## Findings

- No stage-specific finding. Back to the [pack index](README.md).
