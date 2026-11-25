# Stage 1 — Orientation (manure / nutrient plan)

**Stage verdict:** Partially functional.

**Scope:** `get_mmp_status`, `get_manure_applications`, `manage_manure action=status`, `get_field_status`; applicability from greater of installed CFO design capacity and live animal units, fill/fee/application/field nutrient reads.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` (`get_mmp_status`), `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_manure_applications`), `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries`, `src/farmbench/tools/registry/observability.ts` (`get_field_status`) | source-verified | Reads provider-visible `*`/M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#fallbackInputSchema` | source-verified | Read-only. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Non-mutating. |
| Handler | `src/farmbench/tools/registry/compliance.ts`, `src/farmbench/tools/registry/manure-storage.ts` | source-verified | Status derived from state. |
| Engine mutation | `src/farmbench/engine/manure-management.ts#manureManagementStatus` (70), `#MMP_ANIMAL_UNIT_THRESHOLD` (11) | source-verified | `effectiveAnimalUnits = max(capacity, herd AU)` at 101–102. |
| Scheduler / Night caller | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` (106) | source-verified | MMP sweep Nightly. |
| Persisted state / invariants | `src/farmbench/engine/state/manure-invariants.ts`, `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState` | source-verified | Filings/ Capacity bounded; sub-threshold filing invalid. |
| Observation | `src/farmbench/engine/observe-views.ts` (1788) | source-verified | Composes `manureAlerts` (fill/cured only). |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` | source-verified | Fees/penalties post if path reached. |

## Positive path

`manureManagementStatus` correctly derives applicability as `Math.max(animalUnitCapacity, herdAnimalUnits) > 500` (manure-management.ts:89–102), so the implementation matches the stated intent of using the greater of design capacity and live herd animal units.

## Negative / guard path

The opening `standard` facilities are `facility_swine_finisher_small` (design 1000 head × 0.4 AU = 400 AU) and `facility_apiary_yard` (0 AU) (animals.json:169,289); `HERD_CAPACITY_CAPS.swine` is 100 head (registry-livestock-sales.ts:970), so live animal units cannot reach 500 either. No public tool writes `extendedSystems.compliance.manureFacilities` design capacity, so `mmpRequired` is false in playable state.

## Findings

- MF-01 (Critical): MMP applicability unreachable — [findings-and-fixes.md](findings-and-fixes.md).
