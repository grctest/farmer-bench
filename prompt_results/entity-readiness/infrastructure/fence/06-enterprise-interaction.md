# 6. Interaction with the enterprise it serves

## Scope

Search for a live consumer of this fence's condition: `structureProvidesService`
is called only for barn/shed and `failedStorageSpoilageFactor` only for a linked
bin, silo or flower cooler. If no live read consumes the `fence` condition,
record that as the finding rather than assuming the interaction exists; if one
does, require it to change persisted service state and not only publish a
notice.

## Verdict

**Partially functional.** Exactly two live consumers read the registered
`fence` asset, and both change persisted state rather than only a notice:

1. **Theft loss** — `theftExposureFactor` → `theftDeterrenceFactor` →
   `finance/transfers-night.ts#theftNight` multiplies a realized theft debit by
   `1 + 0.35 × (1 − infrastructureKindFactor('fence'))`. A failed fence raises
   the factor by 14% (`1.0 → 1.14`), so the realized loss changes.
2. **Pasture assignment** — `failedInfrastructureKinds` blocks
   `validatePastureAssignment` (see stage 4).

Nothing reads the fence's condition through the structure-service or storage
stack (`structureProvidesService` only barn/shed; `failedStorageSpoilageFactor`
only bin/silo/cooler), and the persisted `field.infrastructureServiceFactor` by
which a degraded fence was supposed to derate general field service has **no
reader** (FENCE-07). The opening `perimeter_fence` structure and the paddock
`fenceOk` flag are separate, unlinked fence books (FENCE-02).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Theft uplift declared | pass | source-verified | `THEFT_UPLIFT_BY_ASSET = { fence: 0.35, gate: 0.2 }` (`farm-security.ts` 76–82) |
| Condition→uplift | pass | source-verified | `theftUpliftForKind` = `uplift × (1 − infrastructureKindFactor(state, kind))` (`farm-security.ts` 88–94); failed fence → factor 0.6 → uplift 0.14 |
| Theft settlement | pass | source-verified | `theftDeterrenceFactor` includes `exposureShare = theftExposureFactor` (`farm-security.ts` 545, 563–566); `theftNight` multiplies `lossBySeverity` and posts `losses`/`cash` (`finance/transfers-night.ts` 218–300) |
| Pasture gate | pass | source-verified | `failedInfrastructureKinds` → `validatePastureAssignment` → `PASTURE_ASSET_FAILED` (`housing.ts` 572–597) |
| Structure service | n/a (fence not a structure) | source-verified | `structureProvidesService` called only in `registry/housing.ts` 320 (barn) and `registry/machinery-logistics.ts` 1521 (shed) |
| Storage spoilage | n/a | source-verified | `failedStorageSpoilageFactor` scopes to `grain_bin`/`silo`/`flower_cooler` (`infrastructure-assets.ts` 1387–1423) |
| General field derate consumed | **fail** | source-verified | `applyInfrastructureServiceDerates` writes `field.infrastructureServiceFactor` (`infrastructure-service.ts` 262–295); `rg` finds no reader of that field outside the writer (FENCE-07) |
| Grazing fence seam | parallel book | source-verified | paddock `fenceOk` is a separate boolean (`housing.ts` 126, 689; `fence_check` at `FENCE_REPAIR_COST_CENTS = 1,500`); the fence asset never writes it (FENCE-02) |
| Recovery clears effect | pass | source-verified | repair sets condition 100 / `failed:false` → `infrastructureKindFactor` 1 → uplift 0; pasture block clears |
| Economic magnitude | note | source-verified | theft event p=0.05, low severity base 2,500c; max fence differential = 2,500 × 0.14 = 350c/event → 17.5c expected/year (see stage 11) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `get_security_status` / `get_infrastructure_status` expose the uplift; the settlement runs on the `theft` event Night | source-verified |
| Exact schema | read-only status schemas; no fence-specific input | source-verified |
| Availability predicate | `THEFT_UPLIFT_BY_ASSET` is read whenever the fence asset exists; no prerequisite beyond state | source-verified |
| Dispatcher | no new tool; reads flow through observation and `finance` Night | source-verified |
| Handler | `theftExposureFactor` (`farm-security.ts` 101–109), `theftDeterrenceFactor` (563–566), `securityStatusView` (589–620) | source-verified |
| Engine mutation | `theftNight` posts a once-keyed `losses`/`cash` entry and a `THEFT_LOSS` notice (`transfers-night.ts` 218–300) | source-verified |
| Scheduler/Night caller | finance night sweep invokes `theftNight`; `advanceInfrastructureNight` (`automation.ts` 574) is the only fence failure writer | source-verified |
| Persisted state & invariants | `ledger`/`finance.cashCents` move; `failed` persists; `assertInfrastructureState` valid |
| Observation/alert | `projectInfrastructureView.perimeter` publishes `fenceUpliftPct`, `failedAssetIds`, `theftExposureFactor` (`observe-views.ts` 4147–4156); `assetWatch` row `affects:['theft']` | source-verified |
| Ledger/NAV settlement | theft loss debits `losses`; fence NAV writes down via `infrastructureAssetNavValueCents` | source-verified |
| Exact source symbols | `THEFT_UPLIFT_BY_ASSET`, `theftUpliftForKind`, `theftExposureFactor`, `theftDeterrenceFactor`, `theftNight`, `failedPerimeterAssetIds` | source-verified |

## Notes

- `theftDeterrenceFactor` clamps the final factor to `0.05..1`, so on a
  heavily secured farm the 1.14 exposure multiplier can be clamped back to 1
  and the fence difference disappears.
- The pre-existing opening `perimeter_fence` structure contributes nothing to
  theft because only the inventory asset is read. See FENCE-02.
