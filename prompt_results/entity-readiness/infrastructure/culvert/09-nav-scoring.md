# Stage 9: NAV, write-down and scoring

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_nav_breakdown` publishes `infrastructureAssetNavCents` as an optional audited row |
| Reachable | PASS | NAV computed on every scoring snap and at terminal |
| Executed | PASS | `computeNav` folds `infrastructureAssetNavValueCents` into `structures` |
| Effective | PASS | condition scaling and one failure write-down; weather damage owns the structure resale write-down |
| Observable and recoverable | PASS | breakdown labels every bucket basis; failed asset names repair tool |
| Settled and durable | PASS | `reconcileNavBreakdown`/`assertNavBreakdownReconciles` keep parts = whole |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / action and exact schema.** `get_nav_breakdown` (read-only) exposes an `infrastructureAssetNavCents` optional money field in `NavBreakdownSchema`; `NavValue.basis` tags holding vs forced (`state-model.md#NAV views`).
- **Registration and availability predicate.** `computeNav` / `computeDetailedNav` are called from `scoreFarmRun`, `navFor`, `detailedNavSync` and the covenant night pass; no tool prerequisite.
- **Handler.** `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts#infrastructureAssetNavValueCents`) reduces registered assets: `basis = infrastructureRegistrationCostCents(kind)`, `condition = bounded(conditionPct,0,100,100)/100`, `writeDown = failed ? repairCostCents : 0`, value `max(0, round(basis×condition) − round(writeDown))`.
- **Engine mutation.** None (NAV is a read). `applyStructureWeatherDamage` owns the structure condition/resale pair; infrastructure assets are priced from condition, so no second pricing path.
- **Scheduler/Night caller.** `covenantsNight` evaluates `computeNav(next).total`; terminal scoring uses `scoreFarmRun`.
- **Persisted state and invariants.** `scoring.ts:788-796` adds the infrastructure value to `structures` and returns the audit row at `:858`; `reconcileNavBreakdown`/`assertNavBreakdownReconciles` and `NAV_BUCKET_PRODUCERS` keep it consistent. `assertSafeInteger` guards the totals.
- **Observation/alert.** `NAV_BUCKET_BASES` labels `infrastructureAssetNavCents` as `basis`; `navBasisLabels` publishes labels next to the numbers.
- **Ledger/NAV settlement.** Registration posts 100,000c; paid repair posts 15,000c; the NAV write-down is a single condition/failure adjustment, restored on repair. No cash posting from NAV itself.
- **Exact symbols.** `computeNav`, `computeDetailedNav`, `scoreFarmRun`, `infrastructureAssetNavValueCents`, `infrastructureAssetNavCents`, `FORCED_LIQUIDATION_HAIRCUTS`, `reconcileNavBreakdown`, `applyStructureWeatherDamage`.

## Entity-specific checks

- `computeNav`/`computeDetailedNav` include the single-authority structure write-down: `applyStructureWeatherDamage` writes the canonical condition/resale pair and scoring prices basis minus one condition write-down (`scoring.md#Single-authority valuation adjustments`, source-verified in `scoring.ts:788-796`). **source-verified**
- `FAILED_BIN_SPOILAGE_STEP = 0.25` and `failedStorageSpoilageFactor` reach the sale side via `market-system.ts:631` and `storage.ts:2435`; these are bin/silo/cooler paths, not the culvert write-down. **source-verified**
- A failed culvert reduces NAV once: at 85% condition and failed, value = `100,000×0.85 − 15,000 = 70,000c` (a 30,000c drop from 100,000c), not a double charge. **source-derived arithmetic**
- Repair restores condition 100 and clears `failed`, returning the asset NAV to 100,000c. **source-verified**
- Guardrail check: `extendedSystems.power.availabilityFactor` is produced by `applyPowerAvailabilityBucket` (`power-system.ts#derivePowerAvailabilityFactor`) and consumed by `environmentalQualityBreakdown` (`scoring.ts:681-683`) only when the opt-in seam exists; it is not credited to the culvert. **source-verified**

## Findings

- No stage-specific finding. See pack-wide [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
