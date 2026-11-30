# Findings and fixes — MMP compliance (`manure management plan`) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` only (2026-11-30). Open findings are **source-verified**; prior packs are **historical/committed-artifact**. No runtime provider, dispatcher probe, `bun test` or full suite was run. 4 finding(s) remain open; every previously-open finding now closed by current source is listed under **Resolved since the prior audit** with its exact closing symbol.

## Open findings (still present in current source)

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

## Resolved since the prior audit

- **Night generation path live.** Closed by `src/farmbench/engine/finance-system.ts`; manure generation posts at Night.
- **Guardrail helpers live.** Closed by `waste-system.ts#manureStorageSafe + manure-storage.ts#manureReconciliation`; called by advanceManureStorageNight, daysToFull, manureAlerts, status and apply_manure.
- **Single generation authority with labelled estimators.** Closed by `manure-management.ts generation writers`; one authority, labelled estimators.
- **Facility condition decays.** Closed by `finance/household-night.ts MANURE_FACILITY_MONTHLY_WEAR_PCT + structuresWearNight`; conditionPct decays and NAV prices condition.
- **MMP filing invariant relaxed.** Closed by `manure-invariants.ts Array.isArray check`; storage-driven filings no longer trip the invariant.
- **Construction-review notice maps to file_report.** Closed by `observe-alerts.ts#noticeEnablingTool`; the enabling tool resolves for both review codes.
- **Setbacks / winter gates live.** Closed by `manure-application.ts / agronomy.ts gates`; application setback and winter gates are consumed.
- **M-01.** Closed by `observe-alerts.ts construction-review codes -> file_report`; construction-review overdue/required map to file_report and noticeEnablingTool validates.
- **M-02.** Closed by `manure-invariants.ts Array.isArray check`; the filing invariant checks only that facilityInstanceIds is an array.
- **M-03.** Closed by `finance/household-night.ts facility wear + scoring-nav-helpers.ts#manureFacilityNavValueCents`; facility condition decays and NAV prices condition.

No source, test, catalog, config, prompt or `lat.md/` file was modified during this renewal.
