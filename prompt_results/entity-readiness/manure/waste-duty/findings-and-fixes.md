# Findings and fixes — Waste duty (`waste duty`) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` only (2026-11-30). Open findings are **source-verified**; prior packs are **historical/committed-artifact**. No runtime provider, dispatcher probe, `bun test` or full suite was run. 5 finding(s) remain open; every previously-open finding now closed by current source is listed under **Resolved since the prior audit** with its exact closing symbol.

## Open findings (still present in current source)

#### M-09 — Pollution-rider liability has no live activation path
`POLLUTION_RIDER_DEFAULT_CAP_CENTS = 0` (`waste-system.ts:648`). `pollutionLiabilityCents` (`:656-670`) prices rider cover only when `riderActive` is true with a positive cap. Its only production caller, `wasteInspectionOutcome` (`:687-724`), is invoked from `automation.ts:320-327` **without** `riderActive`/`riderCapCents`, so `riderActive` defaults false and liability is always the full spill penalty. A source search of `tools/registry/` finds no tool that writes a rider into state. The rider is a claim, not a mechanic.

**Fix:** Add an activation tool that persists `riderActive`/`riderCapCents` in the waste seam and pass them from `automation.ts:320`, or delete the rider from published economics until live.
**Positive regression:** With an activated rider and an uncontained spill, inspection liability equals the capped rider amount.
**Negative regression:** Without activation, a spill still posts the base 500¢ spill penalty and rider liability remains zero.

### Medium

#### M-04 — No field-scout read of the storage seam
`scout_field` (`tools/registry/field-work.ts`) contains no reference to `manureStorage`/`daysToFull`/`manage_manure` (source-verified). The only direct facility read is `manage_manure action:status` (`tools/registry/manure-storage.ts:70-115`); alerts surface via `observe-views.ts:2679`. The gap is the field-scout path, not observation as a whole.

**Fix:** Add facility fill/`daysToFull` to `scout_field`, or document `manage_manure action:status` as the sole facility read in `lat.md/environmental-systems.md`.
**Positive regression:** Scouting a field next to a near-full facility reports fill and the `manage_manure` tool.
**Negative regression:** A field with no facility yields empty facility data rather than a fault.

#### M-10 — Expired dead-stock Night poster is realism-gated, not universal
A live poster exists: `advanceDisposalCompounding` (`livestock-husbandry.ts:1490-1497`) uses `staleDisposalClock`/`deadStockCompliance` (`:1425-1456`) and `disposalCompoundingNight` (`finance/lifecycle-night.ts:47-52`) is called at `finance-system.ts:136`. But the helper returns state unchanged unless `rulesetId === 'realism_v1'` or `extendedSystems.enableDisposalCompounding === true` (`:1496-1497`), so under the `standard` ruleset used here there is no poster. Partially resolved, not fully fixed.

**Fix:** Enable disposal compounding in the standard ruleset, or document the realism gate in `lat.md/environmental-systems.md` and expose `enableDisposalCompounding` to the agent.
**Positive regression:** Under `realism_v1`, a herd 4 days past its 24–72 h deadline posts one compounding fine and complaint.
**Negative regression:** Under `standard`, the same herd yields a notice only and no compounding cash debit.

### Low

#### M-05 — Storage invariant hardcodes facility/windrow/haul caps
`invariants-extra.ts#assertManureStorageState:1132-1137` uses literals `12`, `12`, `24` instead of `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS` (`manure-storage.ts:102-104`), with no windrow-feedstock reconciliation.

**Fix:** Import the named constants into `invariants-extra.ts` and add a bounded feedstock-vs-facility mass-reconciliation check.
**Positive regression:** A legal facility/windrow set passes the invariant next tick.
**Negative regression:** A forged oversized windrow is rejected before persistence.

#### M-06 — Prompt identity premise is stale: facility, species and duty tables are distinct
`MANURE_STORAGE_KINDS` (`manure-storage.ts:85-89`) prices capacities by pit/lagoon/stockpile (12,000/18,000/8,000¢ overflow fines); the 500¢ base spill penalty lives in `waste-system.ts` (`WASTE_SPILL_BASE_PENALTY_CENTS`); `MANURE_PROFILE_BANDS` (`manure-application.ts:37`) has four species profiles and `WASTE_DUTY_REGULATIONS` (`waste-system.ts:552`) eleven duty kinds. The prompt clause that all three tables load `waste duty` is false.

**Fix:** In audit prompts and facing docs name `MANURE_STORAGE_KINDS` as the facility pricing authority and `WASTE_DUTY_REGULATIONS` as the duty authority, with `MANURE_PROFILE_BANDS` identified as a separate species table.
**Positive regression:** An agent queries `manage_manure action:status`/`get_waste_status` rather than a nonexistent profile band.
**Negative regression:** A caller-supplied nutrient value is ignored by `apply_manure` (`tools/registry/manure.ts:180-195`).

Shared-code note (not re-counted): the MMP filing handler still hardcodes the 5-year retention window (`tools/registry/compliance.ts:144`, `manure-invariants.ts:212`) — tracked as M-11 in the management-plan entity.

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
- **M-09.** Closed by `waste-system.ts#activatePollutionRider / #pollutionRiderPremiumCents / #pollutionRiderFor / #pollutionLiabilityCents`; activate_pollution_rider posts a live priced premium and feeds capped liability; the rider is no longer a dead claim.

No source, test, catalog, config, prompt or `lat.md/` file was modified during this renewal.
