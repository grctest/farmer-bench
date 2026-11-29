# Findings and fixes — Waste duty (`waste duty`)

Full rewrite against current source (HEAD `b170effb`). Every open finding re-verified by direct read; items that no longer reproduce are under **Now fixed** with current-source proof. Ranked by severity; each finding has an exact file/symbol fix and positive/negative regressions.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). Evidence **source-verified** = direct read of current `src/`; **committed-artifact** = prior 2026-11-27 pack (IDs only); **runtime-probed: none**.

## Open findings (5)

### High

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

## Now fixed since the prior artifacts

- **M-01 (was High):** `observe-alerts.ts:2310-2311` maps both construction-review codes to `file_report`; `noticeEnablingTool` validates (`:2319-2324`). **source-verified**.
- **M-02 (was Medium):** `manure-invariants.ts:207` checks `Array.isArray` only; storage-driven filings no longer trip the invariant. **source-verified**.
- **M-03 (was Medium):** `finance/household-night.ts:13,42-50` decays facility condition 0.5%/monthly; `scoring-nav-helpers.ts:58-70` prices NAV by condition. **source-verified**.

## Guardrail premise resolved

`waste-system.ts#manureStorageSafe` and `manure-storage.ts#manureReconciliation` are live (`manure-storage.ts:511,630,1061`; registry status; `apply_manure`) — no longer reported as dead helpers.
