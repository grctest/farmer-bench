# Findings and fixes — swine

Counts (this run): **Critical 0 · High 0 · Medium 2 · Low 3.**

Evidence classes: source-verified unless stated. No finding rests on a runtime probe.

## Resolved since prior audit

The prior run in this folder reported `P-01` … `P-04`. Re-checked against current source:

| Prior id | Disposition | Current evidence |
|---|---|---|
| P-01 (Medium) — swine cannot claim any species chore, including universal mortality pickup | **Still open** | `species-husbandry.ts#detailKindFor` (:265-272) still returns `null` for `swine`, and `#performSpeciesChore` (:288-292) rejects before the `mortality_pickup` (`species:'any'`) exemption. Deadstock disposal remains reachable via `husbandry_task task=dispose` (`tools/registry/animal-care.ts`:657-758). See F-SW-01. |
| P-02 (Low) — pork grade ignores withdrawal/clinical sickness enforced by the processor gate | **Still open** | `livestock-processing.ts#swineCarcassGradeForHerd` (:382-390) still passes only `quarantined`; `#processorDeliveryAcceptance` (:964-998) refuses `clinicalSick`/`withdrawalActive` and enforces welfare. See F-SW-02. |
| P-03 (Low) — processor acceptance echoes a caller-supplied carcass grade | **Still open** | `livestock-processing.ts#processorDeliveryAcceptance` still returns `grade: input.carcassGrade ?? 'A'` (:1022); the multiplier (:1014-1016) does not use it and live callers pass state grades. See F-SW-03. |
| P-04 (Low) — underweight demerit silently disabled if swine market weight missing | **Still open but guarded** | `COHORT_MARKET_WEIGHT_KG.swine = 140` (`livestock-health.ts`:286), so `swineCarcassGrade`'s `marketWeightKg > 0` guard is live today; a future catalog removal would silently drop the demerit. See F-SW-04. |

---

## F-SW-01 (Medium) — Swine has no species-detail mapping, so the universal `mortality_pickup` chore is rejected and no swine chore alerts exist

- **Severity:** Medium.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/species-husbandry.ts#detailKindFor`
  (:265-272) returns `null` for `swine`; `#performSpeciesChore` (:275-292) returns
  `WRONG_SPECIES` at :290 before the `mortality_pickup` exemption; `#speciesChoreAlerts`
  (:657) skips herds with no detail kind, so no swine chore alert is generated.
- **Why it matters:** `mortality_pickup` is advertised for `species:'any'`
  (`SPECIES_CHORES`), yet a swine herd cannot use it; deadstock pressure compounds with no
  advertised chore path. Disposal through `husbandry_task task=dispose` exists, so the
  impact is the broken advertised surface and the missing chore seam, not a dead end.
- **Exact fix:** special-case `mortality_pickup` before the `kind === null` rejection (it is
  universal), or add a swine kind to `detailKindFor` with matching chore profiles; then let
  `speciesChoreAlerts` publish swine rows.
- **Positive regression:** a swine herd with a death can `perform_species_chore
  choreId=mortality_pickup`; the 1200c cost posts and the disposal clock pairs the death.
- **Negative regression:** a poultry-only chore such as `collect_eggs` is still rejected for
  swine with `WRONG_SPECIES`.

## F-SW-02 (Low) — Pork carcass grade ignores withdrawal, clinical sickness and welfare that the processor gate enforces

- **Severity:** Low (latent: the sale gate refuses before any outlet prices).
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/livestock-processing.ts#swineCarcassGrade`
  (:357-379) and `#swineCarcassGradeForHerd` (:382-390) read weight, condition, health and
  `quarantined` only; `#processorDeliveryAcceptance` (:964-1024) refuses `clinicalSick`,
  `withdrawalActive`, welfare below `50`, and weight bounds.
- **Why it matters:** the "same truth at every outlet" invariant is not met by the grade
  helper; a withdrawn or clinically sick pig grades `A` while being refused. Any future
  outlet that prices the grade before the gate would misprice.
- **Exact fix:** fold persisted withdrawal/clinical-sick/welfare truth into the shared
  grade helpers (return `processing` for a blocked herd) rather than patching swine alone.
- **Positive regression:** a withdrawn herd returns `processing` and delivery reasons
  include `withdrawal`.
- **Negative regression:** a healthy, non-withdrawn herd still grades `A`.

## F-SW-03 (Low) — Processor acceptance accepts and echoes a caller-supplied carcass grade

- **Severity:** Low.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`
  (:964); `grade: input.carcassGrade ?? 'A'` (:1022); `carcassGrade` declared on
  `DeliveryAcceptanceInput` (:943-944).
- **Why it matters:** the contract claims caller independence, but the returned grade is
  caller-controlled; a forged `A` is echoed (though not multiplied).
- **Exact fix:** remove `carcassGrade` from the input and require the state-derived grade,
  or ignore it and compute the grade inside.
- **Positive regression:** passing `carcassGrade:'A'` for a `C` herd cannot change the
  returned grade.
- **Negative regression:** a genuine `A` herd is accepted unchanged.

## F-SW-04 (Low) — Underweight demerit depends on a present swine market-weight entry

- **Severity:** Low.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `livestock-processing.ts#swineCarcassGrade` (:373-377):
  `marketWeightKg = COHORT_MARKET_WEIGHT_KG['swine'] ?? 0` and
  `if (marketWeightKg > 0 && weight < marketWeightKg * 0.8)`.
- **Why it matters:** the entry is `140` today (`livestock-health.ts`:286), so the demerit is
  live; if the catalog entry were removed, a light pig would grade higher with no error.
- **Exact fix:** treat a missing market weight as a configuration error (throw or
  `processing`) instead of silently skipping the demerit.
- **Positive regression:** with `140` present, a 60 kg pig accrues the demerit.
- **Negative regression:** a full-weight pig still grades `A`.

## F-SW-05 (Medium) — Pen-cleaning due tracking is feedlot-only, so swine pens have no deadline or alert

- **Severity:** Medium.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/care.ts#penCleaningDueDays` (:348-356)
  returns `null` unless `herd.speciesId === 'feedlot'`; `#careStatus` (:402-453) therefore
  never emits `pen_cleaning_due` for swine, and `species-husbandry.ts#speciesChoreAlerts`
  (:677-687) only publishes the pen-cleaning alert when that helper returns a value.
- **Why it matters:** the prompt's upkeep matrix requires swine pen cleaning on
  `PEN_CLEANING_INTERVAL_DAYS`; swine can pay for `pen_cleaning`/`bedding`, but nothing
  tracks the interval, raises an overdue alert, or prices the delay. Ammonia and pest
  pressure still rise from stale bedding, so the consequence exists while the schedule and
  observation do not.
- **Exact fix:** generalize `penCleaningDueDays` to every confined species (or at least
  swine) using the same 7-day interval and bedding stamp, and keep the feedlot-specific
  wording only in the alert text.
- **Positive regression:** a swine herd with bedding older than 7 days gets
  `pen_cleaning_due` in `careStatus` and a species alert naming `manage_livestock
  action=pen_cleaning`.
- **Negative regression:** a freshly cleaned swine pen reports no due flag, and layer
  behavior is unchanged.

## Enhancement summary

| Id | Disposition | Evidence |
|---|---|---|
| P-01 | Still open → F-SW-01 | source-verified |
| P-02 | Still open → F-SW-02 | source-verified |
| P-03 | Still open → F-SW-03 | source-verified |
| P-04 | Still open (guarded) → F-SW-04 | source-verified |
| F-SW-05 | New | source-verified |
