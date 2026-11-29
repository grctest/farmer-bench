# Findings and fixes — MMP compliance (`manure management plan`)

Full rewrite against current source (HEAD `b170effb`). Every open finding was re-verified by direct read; findings that no longer reproduce are listed under **Now fixed** with current-source proof. Ranked by severity; each carries an exact file/symbol fix and a positive and negative regression.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + second-year replay (analytical). Evidence **source-verified** = direct read of current `src/`; **committed-artifact** = prior 2026-11-27 pack (IDs only). **runtime-probed: none** — no dispatcher probe, `bun test`, check chain or live model was run.

## Open findings (4)

### Medium

#### M-04 — No field-scout read of the storage seam
`scout_field` is defined in `tools/registry/field-work.ts` and contains no reference to `manureStorage`, `daysToFull` or `manage_manure` (source-verified). The only direct facility read is `manage_manure action:status` (`tools/registry/manure-storage.ts:70-115`, publishes level/`daysToFull`); alerts surface via `observe-views.ts:2679`. The gap is the field-scout path, not observation as a whole.

**Fix:** Add facility fill/`daysToFull` to `scout_field` (`tools/registry/field-work.ts`), or document `manage_manure action:status` as the sole facility read in `lat.md/environmental-systems.md`.
**Positive regression:** Scouting a field next to a near-full facility reports fill and the `manage_manure` next tool.
**Negative regression:** A field with no facility yields empty facility data, not a fault.

### Low

#### M-05 — Storage invariant hardcodes facility/windrow/haul caps
`invariants-extra.ts#assertManureStorageState:1132-1137` uses literals `12`, `12`, `24` instead of `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS` (`manure-storage.ts:102-104`), and does not reconcile windrow feedstock against facility level.

**Fix:** Import the named constants into `invariants-extra.ts` and add a bounded feedstock-vs-facility mass-reconciliation check.
**Positive regression:** A legal facility/windrow set passes the invariant on the next tick.
**Negative regression:** A forged oversized windrow is rejected before persistence.

#### M-06 — Prompt identity premise is stale: facility, species and duty tables are distinct
`MANURE_STORAGE_KINDS` (`manure-storage.ts:85-89`) is the sole facility pricing/capacity authority (pit/lagoon/stockpile; 12,000/18,000/8,000¢ overflow fines; 1.2/0.8/0.4¢/kg capacity). `MANURE_PROFILE_BANDS` (`manure-application.ts:37`) is keyed by four species profiles; `WASTE_DUTY_REGULATIONS` (`waste-system.ts:552`) has eleven duty kinds. The prompt clause that all three tables load `manure management plan` is false.

**Fix:** In audit prompts and facing docs name `MANURE_STORAGE_KINDS` as the sole pricing/capacity authority, with `MANURE_PROFILE_BANDS`/`WASTE_DUTY_REGULATIONS` identified as separate species and duty tables.
**Positive regression:** An agent queries `manage_manure action:status` for facility state rather than a nonexistent profile band.
**Negative regression:** A caller-supplied nutrient value is ignored by `apply_manure` (`tools/registry/manure.ts:180-195`), which scales state-derived nutrients only.

#### M-11 — Filing handler and invariant hardcode the 5-year retention window
`fileManureManagementPlan` sets `state.clock.yearIndex + 5` (`tools/registry/compliance.ts:144`); `manure-invariants.ts:212` independently requires `filedAt.yearIndex + 5`. The named constant `MMP_RECORD_RETENTION_YEARS = 5` (`manure-management.ts:23`) is not imported by either site; the literals agree today but can drift.

**Fix:** Import `MMP_RECORD_RETENTION_YEARS` in the compliance registry and invariant and use it for the retention stamp/check.
**Positive regression:** A filing in year 3 stores retention through year 8 and passes the invariant.
**Negative regression:** A forged retention year other than filed year + 5 is rejected without a ledger posting.

## Now fixed since the prior artifacts

- **M-01 (was High, NO LONGER REPRODUCES):** `observe-alerts.ts:2310-2311` maps `CONSTRUCTION_REVIEW_OVERDUE`/`CONSTRUCTION_REVIEW_REQUIRED` to `file_report`; `noticeEnablingTool` (`:2319-2324`) validates the reference. **source-verified**.
- **M-02 (was Medium, NO LONGER REPRODUCES):** `manure-invariants.ts:207` checks `Array.isArray(filing.facilityInstanceIds)` only — no `.length > 0` requirement. A storage-driven filing with >500 AU from `manureStorageAnimalUnits` (`manure-management.ts:43-54,139-141`) no longer trips the invariant. **source-verified**.
- **M-03 (was Medium, NO LONGER REPRODUCES):** `MANURE_FACILITY_MONTHLY_WEAR_PCT = 0.5` (`finance/household-night.ts:13`) and the facility map in `structuresWearNight` (`:42-50`) decay `conditionPct` every 30 days; `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:58-70`) prices NAV by condition. **source-verified**.

## Guardrail premise resolved

`waste-system.ts#manureStorageSafe` and `manure-storage.ts#manureReconciliation` are **live**: called by `advanceManureStorageNight` (`manure-storage.ts:511`), `daysToFull` (`:630`), `manureAlerts` (`:1061`), the registry status path and `apply_manure`. They are no longer reported as dead helpers.
