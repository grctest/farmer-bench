# Stage 1 — Orientation (v4)

**Works.** `get_mmp_status` reports `animalUnitCapacity`, `effectiveAnimalUnits`, `thresholdAu`, `mmpRequired`, classification, fee quotes and cadence echoes from `manureManagementStatus` (`engine/manure-management.ts:68-167`); `get_manure_applications` and `get_nmp_status` are exposed.

**Still broken (F1).** The standard opening still derives capacity from `STARTING_FACILITIES_BY_CONFIG.standard` (`manure-management.ts:56-66`), the threshold remains 500 AU (`:11,102`), and no tool writes `extendedSystems.compliance.manureFacilities` (`:73-76`), so `mmpRequired` stays false and an MMP filing is rejected (`PREREQUISITE`) / invalid (`state/manure-invariants.ts:204-205`). No NEW observation finding was raised in v4. Source-verified, runtime not re-probed.
