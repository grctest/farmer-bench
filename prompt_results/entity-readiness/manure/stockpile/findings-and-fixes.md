# Findings and fixes - manure stockpile (`stockpile`)

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime **not re-probed**. Every finding below is **source-verified**.

Summary: 0 Critical, 1 High, 6 Medium, 4 Low.

---

## SP-01 - Same-day repeated compost application credits nutrients without a second cost

- Severity: High
- Evidence: source-verified
- Symbols: `engine/soil-amendments.ts:253-261` (same-day idempotent no-op returns `costCents: 0`), `engine/manure-storage.ts:991-1108`.
- Why it matters: applying two cured windrows to one field on one day charges the amendment once but credits the second windrow's N/P/K and deletes it - a repeatable nutrient mint.
- Exact fix: in `applyFinishedCompost`, if `applied.data.costCents === 0` and the field already carries an amendment record for this amendment/clock, return `ALREADY_APPLIED`/`PREREQUISITE` without applying nutrients or consuming the windrow; or give compost its own per-windrow idempotency key.
- Positive regression: two windrows applied to the same field on different days each charge and each add nutrients.
- Negative regression: a same-day repeat leaves field nutrients and windrow count unchanged and returns a non-OK code.
- Re-verified: `soil-amendments.ts:253-262` still returns `{ok:true, costCents:0}` for a same-day repeat, and `manure-storage.ts:991-1110` still applies the windrow's N/P/K from `finishedKg` and deletes the windrow regardless of that cost (source-verified).
- Cross-report: the compost-windrow audit covers the same `applyFinishedCompost`/`applySoilAmendment` path; fix it once there and here.

## SP-02 - Compost from an unsupported feedstock species is consumed for no nutrients

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/manure-application.ts:449-453` (`manureProfileIdForSpecies` returns null for e.g. `sheep`), `engine/manure-storage.ts:1035-1108`.
- Why it matters: no soil nutrients settle, but the amendment cash is charged and the windrow is deleted; the agent loses mass and money with an `OK` result.
- Exact fix: reject before charging when the feedstock species has no profile (return `UNSUPPORTED` and keep the windrow), or map every herded species to a profile.
- Positive regression: a pig/cattle/layer windrow applies nutrients and is removed.
- Negative regression: a sheep windrow returns `UNSUPPORTED`, keeps the windrow, and posts no ledger entry.
- Re-verified: `MANURE_PROFILE_BY_SPECIES` has no `sheep` entry (`manure-application.ts:99-108`) so `calculateManureNutrients` returns null (`:481-484`), while `applySoilAmendment` is charged first (`manure-storage.ts:991`) and the windrow is filtered out at `:1095` (source-verified).

## SP-03 - Compost outlet is gated more weakly than `apply_manure`

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:998-1051` vs `tools/registry/manure.ts:324-330,552-591`.
- Why it matters: `apply_manure` penalises unknown field distances and derives winter applicability from effective MMP capacity; `applyFinishedCompost` does neither, so the same manure can be spread with weaker gate enforcement through compost.
- Exact fix: factor one `manureApplicationGate(state, field, clock)` helper used by both outlets, including the unknown-distance penalty and the `effectiveAnimalUnits` authority.
- Positive regression: a field with unknown distances incurs the same efficacy cut through both outlets.
- Negative regression: a field with known, compliant distances incurs no cut through either outlet.
- Corrected scope: `apply_manure` uses `manureManagementStatus().animalUnitCapacity` (design capacity = catalog facilities + storage AU, `manure-management.ts:246-248`), not `effectiveAnimalUnits` (`:257`); `applyFinishedCompost` uses only `manureStorageAnimalUnits` (`manure-storage.ts:1044`). It also hardcodes `immediate_incorporation` (`:1061`) and ignores the field's `incorporatedWithin24hSameDate`/`permanentVegetatedBufferFt` mitigations, so it skips the incorporation-timing gate `apply_manure` applies (`registry/manure.ts:592-604`).
- Re-verified: the unknown-distance penalty at `registry/manure.ts:570-582` still has no counterpart in `manure-storage.ts:998-1051` (source-verified).
- Improved fix: build the shared `manureApplicationGate(state, field, clock)` on `manureManagementStatus().animalUnitCapacity` (the authority `apply_manure` already uses, not `effectiveAnimalUnits`), and route the same unknown-distance penalty, field buffer/incorporation mitigations, incorporation-timing loss and winter branches through both outlets; `applyFinishedCompost` must stop hardcoding `immediate_incorporation`.

## SP-04 - Freeboard alert is unreachable and the MMP overdue alert clears after the penalty

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:1143-1168` (`else if (!manureStorageSafe(...))` only reachable when `fill < 0.8`, where freeboard always exceeds 10%); `engine/manure-storage.ts:1270-1283`; `engine/manure-storage.ts:1296-1301` (uncalled `mmpOverduePenaltyCents`).
- Why it matters: the advertised `manure:unsafe_freeboard` alert can never fire; `manure:mmp_overdue` disappears once `mmp_penalized:<year>` exists even though the annual update is still unpaid; the penalty wrapper has no caller.
- Exact fix: evaluate the freeboard alert with an independent `if`; distinguish `penalized` from `paid` in `mmpCadenceView`; delete or wire `mmpOverduePenaltyCents`.
- Positive regression: a 95%-full facility emits both near-capacity and freeboard alerts; after the Night penalty the MMP alert remains with a "penalized, still unpaid" message.
- Negative regression: a 10%-full facility emits neither; once the annual update is filed the MMP alert clears.
- Re-verified: `manure-storage.ts:1146-1168` (the freeboard branch is the `else` of `fill >= 0.8 || daysToFull <= 7`), `:1272-1277` (a penalized due year is skipped from `unpaidDueYears`), `:1296-1301` (no caller in `src`) (source-verified).
- Cross-report: the `mmpCadenceView` half is shared with the manure-management-plan audit.

## SP-05 - `manure_storage` waste duty is never enforced or charged

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/waste-system.ts:86,100,118,634-659`; `tools/registry/operations.ts:199-204,329-336`.
- Why it matters: the duty is published in `WASTE_DUTY_REGULATIONS` and priced at 8,000 ¢ but nothing adds it to `missedDuties` and neither `collect_waste` nor `contain_spill` can charge it - it is decorative.
- Exact fix: add `manure_storage` to the Night `missedDuties` when a facility is above its freeboard (reuse `manureStorageSafe`), and let collect/contain name the duty.
- Positive regression: a stockpile above 90% fill produces a missed-duty inspection charge.
- Negative regression: a stockpile below freeboard never incurs the duty.
- Re-verified: `waste-system.ts:634-659` pushes only `spill_cleanup` and `dead_stock`; `'manure_storage'` appears only as type/list/cost/regulation entries (`:86,100,118,794-797`); `operations.ts:199-204,329-336` cannot name it (source-verified).
- Cross-report: identical to WD-04 in the waste-duty audit - one `waste-system.ts` fix closes both.

## SP-06 - `apply_manure` models no spreading labour, machinery cost or spreader capacity

- Severity: Medium
- Evidence: source-verified
- Symbols: `tools/registry/manure.ts:735` (`laborMachineryAndSpreadingCost: 'not_modeled'`), `engine/manure-application.ts:456-547`.
- Why it matters: land return is economically free apart from nutrient value, and the "insufficient spreader capacity" failure mode cannot occur, so the economic side of the stockpile loop is incomplete.
- Exact fix: price a spreading operation (machine hours or per-acre rate) and gate on an available spreader with a capacity check, posting through the ledger.
- Positive regression: applying 10 t requires a spreader and posts its cost.
- Negative regression: with no spreader the tool returns a specific `PREREQUISITE`/`MISSING_EQUIPMENT` code without changing field nutrients.
- Re-verified: `registry/manure.ts:735` and `manure-application.ts:456-547` (no machine/labour/rate input) (source-verified). A `spreader` machine kind and lime-spreader gating already exist (`engine/machine-capability.ts:713-756`), so the fix can reuse that pattern.

## SP-07 - MMP filing can violate the plan invariant and fault the harness

- Severity: Medium (cross-entity; owned as Critical by MP-01)
- Evidence: source-verified
- Symbols: `tools/registry/compliance.ts:174` (`animalUnitCapacity: status.animalUnitCapacity`), `engine/manure-management.ts:246-258` (`mmpRequired` uses `effectiveAnimalUnits`), `engine/state/manure-invariants.ts` (`!mmpApplicable(filing.animalUnitCapacity)`).
- Why it matters: a farm made MMP-applicable by its herd while design capacity is <= 500 AU writes a filing the invariant rejects, throwing a `TypeError` (harness fault). Registering stockpile capacity normally raises capacity above 500 and avoids it, hence Medium here.
- Exact fix: persist `status.effectiveAnimalUnits` on the filing, or relax the invariant to validate against persisted effective AU; apply the same authority in `sweepMmpDeadlines`.
- Positive regression: herd raises effective AU above 500 with design capacity 400; `file_report report_type=mmp` succeeds and invariants pass.
- Negative regression: a filing with `animalUnitCapacity` 0 still fails validation.
- Re-verified: `compliance.ts:174`; `manure-management.ts:257-258`; `manure-invariants.ts:214-215` (throws `TypeError`) (source-verified). The synthesis verification log reproduced this as `PIT-01`; the management-plan audit (`MP-01`) owns the canonical fix.

## SP-08 - Facility condition decays with no repair path

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/finance/structure-wear-night.ts:16,33-52`; `engine/scoring-nav-helpers.ts:58-70`.
- Why it matters: condition loses 0.5 % every 30 days and permanently derates NAV, but `repair_structure` only repairs `state.structures`, never `manureStorage.facilities`.
- Exact fix: extend `repair_structure` or add `manage_manure action=repair` to restore manure facility condition at a priced cost.
- Positive regression: repairing a worn stockpile restores condition and NAV.
- Negative regression: repairing an unknown id returns `UNKNOWN_ID` without changing cash.
- Re-verified: `structure-wear-night.ts:33-52` wears each facility's `conditionPct`, `scoring-nav-helpers.ts:58-70` prices NAV by it, and `machinery-repair.ts:446-577` repairs only `state.structures` (source-verified).

## SP-09 - `manage_manure` schema omits handler aliases

- Severity: Low
- Evidence: source-verified
- Symbols: `tools/input-schema-fallbacks.json` (`manage_manure` keys), `tools/registry/manure-storage.ts:97` (`stringArgAny(input,'action','verb')`).
- Why it matters: the handler accepts `verb` as an alias for `action`, but the exported schema does not admit it, so a provider following the schema cannot use a documented-by-code alias.
- Exact fix: add `verb` to the fallback key set (and regenerate the JSON), or drop the alias.
- Positive regression: `manage_manure {verb:'status'}` validates and runs.
- Negative regression: an unknown action still returns `VALIDATION_ERROR`.
- Re-verified: the `verb` alias is live in the handler (`registry/manure-storage.ts:97`) (source-verified).
- Unresolved: the schema half could not be re-read - `tools/input-schema-fallbacks.json` keeps the per-tool key sets on >64 KB lines, which the audit's read/grep-only toolset cannot extract. Retained as reported. The compost-windrow audit reports the same issue as `CW-08`, so fix it once.

## SP-10 - Winter applicability is inconsistent at exactly 500 AU

- Severity: Low
- Evidence: source-verified
- Symbols: `tools/registry/manure.ts:460-462` (`>= 500`), `engine/manure-application.ts:234-237` (`> 500`).
- Why it matters: at exactly 500 AU the registry takes the calibrated branch, but the assessment reports not applicable, so neither the calibrated winter ban nor the legacy provisional ban is applied.
- Exact fix: use one comparison (`>` or `>=`) in both the registry branch selector and `manureWinterSpreadAssessment`.
- Positive regression: at 500 AU a winter liquid application is handled by exactly one ban rule.
- Negative regression: at 499 AU the legacy provisional window still applies.
- Re-verified: `registry/manure.ts:460-462` uses `>= 500`; `manure-application.ts:234-237` uses `> 500` (source-verified). Extra precision: `applyFinishedCompost` falls back to the provisional ban when the assessment is not applicable (`manure-storage.ts:1049-1051`), so at exactly 500 AU compost is banned and `apply_manure` is not.

## SP-11 - Prompt/design premise: the three tables do not all key on storage kind

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/manure-application.ts:37-66` (`MANURE_PROFILE_BANDS` species-keyed), `engine/waste-system.ts:758-810` (`WASTE_DUTY_REGULATIONS` duty-keyed), `engine/manure-storage.ts:89-93,317-323`.
- Why it matters: a reader could believe capacity and overflow are kind constants shared with profile/duty tables; only `MANURE_STORAGE_KINDS` and the cost table are storage-kind keyed. Also `NITROGEN_VOLATILIZATION_FRACTION` (`manure-application.ts:283`) is not exported though cited by design docs.
- Exact fix: correct the design text to name each table's key space, and export `NITROGEN_VOLATILIZATION_FRACTION` or fix the citation.
- Positive regression: documentation names the actual key space of each table.
- Negative regression: link validation still resolves the cited symbols.
- Re-verified: the three key spaces above are unchanged, and `NITROGEN_VOLATILIZATION_FRACTION` is a non-exported const (`manure-application.ts:283`) that `lat.md/environmental-systems.md:21` wiki-links (source-verified).

---

## New findings (enhancement pass)

None. No additional defect met the evidence standard: the two scope gaps found on re-reading
(the compost outlet's hardcoded `immediate_incorporation`, the winter-AU authority) were folded
into SP-03 and SP-10 rather than duplicated as new ids.

## Enhancement pass summary

| ID | Severity | Disposition |
| --- | --- | --- |
| SP-01 | High | Confirmed |
| SP-02 | Medium | Confirmed |
| SP-03 | Medium | Corrected (scope/authority wording) |
| SP-04 | Medium | Confirmed |
| SP-05 | Medium | Confirmed (duplicate of WD-04) |
| SP-06 | Medium | Confirmed |
| SP-07 | Medium | Confirmed (canonical owner MP-01) |
| SP-08 | Low | Confirmed |
| SP-09 | Low | Retained - schema half unresolved |
| SP-10 | Low | Confirmed |
| SP-11 | Low | Confirmed |

Counts: **9 confirmed / 1 corrected / 0 invalidated / 0 new** (+1 unresolved: SP-09).
Cross-report fix collisions: SP-05 = WD-04 (waste-duty); SP-07 = MP-01 (management-plan);
SP-01 shares the `applyFinishedCompost` fix with the compost-windrow audit.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-MMP-AU` - MMP filing records effective AU; handler RangeErrors become envelopes. Source: `tools/registry/compliance.ts; engine/manure-management.ts; engine/state/manure-invariants.ts`. Test: `tests/unit/engine/enh-mmp-capacity.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
