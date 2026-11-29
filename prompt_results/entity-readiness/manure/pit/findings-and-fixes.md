# Findings and fixes — manure pit (`pit`)

Ranking: Critical 0, High 0, Medium 1, Low 2. Source-only; every finding **source-verified**; none runtime-probed. No source, test, catalog, config or `lat.md/` file modified.

## Open findings

### M-04 — No field-scout read of facility fill/days-to-full [Medium]

- **Evidence (source-verified):** A caller search of `tools/registry/` finds `manureStorage`/`daysToFull` only in `tools/registry/manure-storage.ts` and `tools/registry/manure.ts`; no `scout*` tool reads `extendedSystems.manureStorage`. The sole facility read is `manage_manure action:status` (`manure-storage.ts:71-115`, publishing `fillFraction`, `freeboardKg`, `daysToFull`, `mmpCadence`, alerts). Ag/manure alerts surface through `observe-views.ts` (`manureAlerts`), so the gap is the field-scout path, not observation as a whole.
- **Exact fix:** Add facility fill and days-to-full to `scout_field` with an `enablingTool: manage_manure`, or document `manage_manure action:status` as the sole facility read in `lat.md/environmental-systems.md`.
- **Symbol targets:** `tools/registry/manure-storage.ts#manureStorageToolEntries` (status action); `tools/registry/scouting.ts` (`scout_field`); `engine/manure-storage.ts#daysToFull`/`#manureAlerts`.
- **Positive regression scenario:** Scouting a field next to a near-full pit reports fill, days-to-full and the `manage_manure` next tool.
- **Negative regression scenario:** A field with no facility yields empty facility data rather than a fault.

### M-05 — Storage invariant hardcodes facility/windrow/haul caps [Low]

- **Evidence (source-verified):** `state/invariants-extra.ts#assertManureStorageState` checks `storage.facilities.length > 12 || storage.windrows.length > 12 || storage.hauls.length > 24` with literals, while the authorities are `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS` (`manure-storage.ts:102-104`). No named constants are imported in `invariants-extra.ts` for these caps (caller search this session).
- **Exact fix:** Import the three named constants into `invariants-extra.ts` and reference them in `assertManureStorageState`; add a bounded windrow-feedstock vs facility-level reconciliation check.
- **Symbol targets:** `engine/state/invariants-extra.ts#assertManureStorageState`; `engine/manure-storage.ts#MAX_MANURE_FACILITIES`/`#MAX_COMPOST_WINDROWS`/`#MAX_MANURE_HAULS`.
- **Positive regression scenario:** A legal facility/windrow set passes the invariant on the next tick.
- **Negative regression scenario:** A forged oversized windrow is rejected before persistence.

### M-06 — Prompt identity premise is stale: facility, species and duty tables are distinct [Low]

- **Evidence (source-verified):** `MANURE_STORAGE_KINDS` (`manure-storage.ts:85-89`) is the sole facility pricing authority (pit 12,000¢ overflow; capacity rate in `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY:312`). `MANURE_PROFILE_BANDS` (`manure-application.ts:37-66`) is keyed by four species profiles; `WASTE_DUTY_REGULATIONS` (`waste-system.ts:552+`) is keyed by duty kinds including `manure_storage`, not `pit`. The prompt clause that all three tables load `pit` is one-third accurate.
- **Exact fix:** In facing docs/prompt, name `MANURE_STORAGE_KINDS` as the pit pricing authority with `MANURE_PROFILE_BANDS`/`WASTE_DUTY_REGULATIONS` as separate species and duty tables.
- **Symbol targets:** `engine/manure-storage.ts#MANURE_STORAGE_KINDS`/`#MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY`; `engine/manure-application.ts#MANURE_PROFILE_BANDS`; `engine/waste-system.ts#WASTE_DUTY_REGULATIONS`.
- **Positive regression scenario:** An agent queries `manage_manure action:status` for pit state rather than a nonexistent profile band.
- **Negative regression scenario:** A caller-supplied nutrient value is ignored by `apply_manure`; state-derived soil nutrients only are used.

## Now-fixed items (dated findings resolved by current source)

- **FIXED — Night path live, guardrail helpers live.** `advanceManureStorageNight` imported/called at `finance-system.ts:53,147`; `manureStorageSafe` live at `manure-storage.ts:1061` and `tools/registry/manure.ts:595`; `manureReconciliation` live at `manure-storage.ts:511,630,1076` (**source-verified**).
- **FIXED — Single generation authority; dual-estimator claim resolved.** `advanceManureStorageNight` fills from `herdManureKg` delta (`:510-511,614-620`); status labels `dailyGenerationKg` as `calibrated_per_head` and `nightFillKg` as `herd_pool_delta` (`manure-storage.ts:76-84`), so the two figures cannot be mistaken (**source-verified**).
- **FIXED — Facility condition decays.** `finance/household-night.ts:40-52` subtracts `MANURE_FACILITY_MONTHLY_WEAR_PCT` nightly from `manureStorage.facilities[].conditionPct` (**source-verified**).
- **FIXED — MMP filing invariant.** `state/manure-invariants.ts#assertManureManagementPlanState` checks `animalUnitCapacity > 500` and that `facilityInstanceIds` is an array but no longer requires it to be non-empty (`:190-215`) (**source-verified**).
- **FIXED — Construction-review notice enabling tool.** `observe-alerts.ts:2310-2311` maps both review codes to `file_report` (**source-verified**).
- **FIXED — Setbacks and winter gates.** `manure-application.ts#manureSetbackCheck`/`#manureWinterSpreadAssessment` are live through `applyFinishedCompost` and `applySoilAmendment` (**source-verified**).

No runtime path was probed; no dispatcher success is claimed.
