# Orientation

## Scope

Use `get_herd_status`, `get_field_status`, `manage_pasture action=status`, `check_rotation` and `get_lease_status` to establish herd forage demand, leased acres/AUM, standing forage, paddock rest, residual, water, fence and stocking density before grazing.

**Stage status: Partial — readable data exists, but the prompt's field-status surface omits every pasture/paddock/stocking field, and `check_rotation` is unusable until a paddock exists.**

## Evidence matrix

Evidence classes: `SV` = source-verified; `CA` = committed-artifact lead; no `RP` claim is made. Baseline for all evidence: seed `scenario-farm-year` (canonical `farm-year-1y`; no persona seed exists), ruleset `realism_v1`, opening `buildStartingState` (`home_place_40`, 40 leased acres, 60 layers, no paddocks), horizon 365 days.

| Gate | Tool / action and relevant provider schema | Registration / availability | Handler → engine read | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol / class |
|---|---|---|---|---|---|---|---|---|
| Herd condition, feed/water reserves and paddock location | `get_herd_status`; schema exposes `herd_id`, `detail`, `cursor`, `limit`; accepts aliases via normalizer | `foundationToolEntries`; phase `*`; no prerequisite | `foundation.ts` `get_herd_status` → `herdStatus`; reads `state.livestock`, `reserveQualityReport`, `waterSystemStatus`, `conditionScore`, `housing.paddockId` | Read-only, no Night caller | `HerdState`; no mutation | Returns feed/water reserves, `feedDaysRemaining`/`waterDaysRemaining`, `housing.paddockId`, condition, care; alerts for withdrawal/care concerns | No posting | `src/farmbench/tools/registry/foundation.ts#herdStatus`; `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` — SV |
| Field/soil and pasture status | `get_field_status`; schema exposes `field_id`, `field_ids`, `cursor`, `limit` (`include_zones` is a handler-only option); `manage_pasture action=status` exposes `field_id`, `action` | `observabilityToolEntries` phase `*`; `fieldWorkToolEntries` phase `M/A/E`; no prerequisite | `get_field_status` → field rows; `manage_pasture` → status branch reads `field.pastureAcres/forageKgHa` | Read-only | `FieldState`; no mutation | **`get_field_status` omits `pastureAcres`, `forageKgHa`, `graze`, `stocking`, `grazingReserve`** because `derivedForField` projects only five other readouts; `manage_pasture action=status` returns field pasture acres and `forageKg` | No posting | `src/farmbench/tools/registry/observability.ts#derivedForField`; `src/farmbench/engine/observe-views.ts#projectEnvironmentalDerived`; `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` — SV |
| Lease terms, rent schedule and AUM/acre basis | `get_lease_status`; schema exposes `lease_id` (and normalizer alias `leaseId`) | `leasesToolEntries` order 29.6; phase `*`; no prerequisite | `get_lease_status` filters `state.leases.agreements`, computes `upcomingRent` on days 1/215 and `pendingLeaseSettlements` | Night rent settlement reads the same agreements (`leaseRentNight`) | `LeaseAgreement` with `structure: 'grazing'`, `basis`, `animalUnitMonths`, `rateCentsPerAum`, `pastureFieldId`; `assertLeaseRentObligations` | Returns full agreement, `noticeFiledDay`, `upcomingRent` and pending settlements | No direct posting on read; rent posts at Night | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`get_lease_status`); `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` — SV |
| Paddock rotation/readiness | `check_rotation`; schema exposes `paddock_id`, `herd_id`, `days`, `tMinC` | `housingToolEntries` order 81.7; phase `M/A/E`; no prerequisite | `invokeCheckRotation` → `checkRotation(grazingPaddockFor(paddock), { tMinC })`; calls `rotationGate` (fence → water freeze → 21-day rest) | Night does not call `check_rotation`; rest clock advances in `advancePaddocksNight` | `PaddockState`; missing paddock returns `UNKNOWN_ID` | OK returns `canRotate`, `restDays`, `waterHeated`, `drinkableWaterShare`, `tMinC`; refusals return `FENCE_DOWN`, `WATER_FROZEN` or `PASTURE_REST_REQUIRED` | No posting | `src/farmbench/tools/registry/housing.ts#invokeCheckRotation`; `src/farmbench/engine/grazing.ts#rotationGate`, `#checkRotation` — SV |
| Stocking density visibility | No dedicated public tool; `get_observation` returns `infrastructure.derived.stocking` and `pastureAcres` | `get_observation` in `observeToolEntries`, phase `*` | `projectEnvironmentalDerived` → `pastureStockingReadouts`; uses `grazeablePastureAcres` and `stockingDensityAuHa` | Tick computes the same density in `advanceHerdForTick` | No persisted density field; recomputed each read | `get_observation` shows per-herd density, sustainable AU/ha, condition penalty, mortality uplift, overstocked; **not visible from `get_field_status`** | No posting | `src/farmbench/engine/observe-views.ts#pastureStockingReadouts`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` — SV |

## Complete trace

1. `providerVisibleTools` admits all five required tools (none is a placeholder); phase gates expose the reads in Morning/Afternoon/Evening, `get_lease_status` in all phases.
2. `lease_pasture` materializes a field with `pastureAcres` and a `grazing` agreement; before that, the opening `buildStartingState` has no `pastureAcres` or `paddocks`, so `check_rotation` can only return `UNKNOWN_ID`.
3. `get_lease_status` returns the agreement's basis, annual rent, two installments, notice/renewal fields and `pastureFieldId`.
4. `get_herd_status` exposes feed demand indirectly through `dailyFeedKg` in `reserves`/`herdRationStatus`, not a dedicated pasture-demand field; `housing.paddockId` is present but null in the opening.
5. `manage_pasture action=status` is the only named prompt tool showing field `pastureAcres`/`forageKgHa`; paddock rest, residual, fence, water and density are only in `get_observation.infrastructure.derived` (F13).
6. `check_rotation` is the single gate shared with `rotate_pasture`; it returns actionable codes but does not expose `residualCm` or forage availability.
7. No observation alert exists for overstocking or fence failure; `PADDOCK_PARASITE_LOAD` is emitted from the tick when an occupied herd's parasite load is ≥ 0.3.

## Findings touched

- **F13 (Medium):** `get_field_status` drops the pasture/paddock/stocking block; orientation must fall back to `get_observation`.
- **F6 (High):** `check_rotation` can report `FENCE_DOWN`, but no public repair argument and no natural failure writer exist.
- **F7 (High):** an occupied paddock is reset to `restDays: 0`, and `check_rotation` refuses re-entry without distinguishing occupancy.

Runtime behaviour was not re-probed; all statements are source-verified.

## Post-remediation status (2026-12-31)

**Functional.** `get_field_status` now publishes field `pastureAcres`, `grazingReserve`, `stocking` and the paddock `graze` readout via the shared projection authority (F13), and the fence failure/repair path is reachable (F6). Verified by the F13/F6 regression tests in `tests/unit/engine/agent-readiness-v6-pasture-grazing-lease.test.ts`.

