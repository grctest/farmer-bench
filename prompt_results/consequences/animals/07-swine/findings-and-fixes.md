# Findings and fixes — swine

Counts: Critical 0 · High 0 · Medium 3 · Low 1.

## Resolved since prior audit

No prior audit artifacts exist in this output directory (it was empty at start).

---

## P-01 — Swine cannot claim any species chore, including universal mortality pickup

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact file/symbol:** `src/farmbench/engine/species-husbandry.ts#detailKindFor`
  (:265-272) returns `null` for `swine`; `#performSpeciesChore` (:275) returns
  `WRONG_SPECIES` at :288-289 before the `mortality_pickup` (`species:'any'`) exemption
  at :290.
- **Why it matters:** `mortality_pickup` is advertised for `species:'any'` (SPECIES_CHORES
  :234-240), but a swine herd is rejected outright. Deadstock cannot be picked up through
  the chore tool, no swine chore alerts are produced, and disposal pressure compounds
  with no advertised recovery path.
- **Exact fix:** add a swine branch to `detailKindFor` (e.g. a `monogastric`/`swine` kind)
  and register matching chore profiles, or special-case `mortality_pickup` before the
  `kind === null` rejection so the universal chore works for every species.
- **Positive regression:** a swine herd with a mortality can `perform_species_chore
  chore=mortality_pickup`; the cost posts and the deadstock clock clears.
- **Negative regression:** a non-universal poultry chore (e.g. `collect_eggs`) is still
  rejected for swine with `WRONG_SPECIES`.

## P-02 — Pork carcass grade ignores withdrawal and clinical sickness enforced by the processor gate

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact file/symbol:** `src/farmbench/engine/livestock-processing.ts#swineCarcassGradeForHerd`
  (:382-390) passes only `quarantined`; `#processorDeliveryAcceptance` (:964) additionally
  refuses `withdrawalActive` (:972) and `clinicalSick` (:968-970).
- **Why it matters:** the "same health/withdrawal/grade truth at every outlet" invariant is
  not met by the grade helper: a pig under antibiotic withdrawal or clinically sick can be
  graded `A` for pricing while delivery is refused. Any outlet that prices from the grade
  before applying the gate can misprice.
- **Exact fix:** fold the persisted withdrawal/clinical-sick truth into
  `swineCarcassGradeForHerd` (return `'processing'`), or make every outlet call
  `processorDeliveryAcceptance` before consuming the grade.
- **Positive regression:** a herd with active withdrawal grades `processing` and is
  refused with reason `withdrawal`.
- **Negative regression:** a healthy, non-withdrawn herd grades `A` exactly as today.

## P-03 — Processor acceptance passes a caller-supplied carcass grade

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact file/symbol:** `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`
  (:964); `grade: input.carcassGrade ?? 'A'` (:1022); field declared at :943-944 as
  "caller args ignored".
- **Why it matters:** the contract says the grade is caller-independent, but the function
  reads `input.carcassGrade` and defaults to `'A'`. A caller can inject a premium label (or
  silently get `A`), contradicting the anti-laundering design.
- **Exact fix:** drop `carcassGrade` from the input and require the state-derived grade
  (e.g. `swineCarcassGradeForHerd`); refuse when none is supplied.
- **Positive regression:** passing a forged `carcassGrade:'A'` for a `C` herd cannot change
  the returned grade.
- **Negative regression:** a genuine `A` herd is still accepted with unchanged multiplier.

## P-04 — Underweight demerit silently disabled if the swine market weight is missing

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact file/symbol:** `src/farmbench/engine/livestock-processing.ts#swineCarcassGrade`
  (:357): `marketWeightKg = COHORT_MARKET_WEIGHT_KG['swine'] ?? 0` (:373) and the guard
  `if (marketWeightKg > 0 && weight < marketWeightKg * 0.8)` (:377).
- **Why it matters:** if the market-weight entry is absent (or zero), the underweight
  demerit never fires and a light pig grades higher than intended, with no error.
- **Exact fix:** treat a missing market weight as a configuration error (throw or return
  `'processing'`) rather than skipping the demerit.
- **Positive regression:** with the entry present, a 0.5× weight pig accrues the demerit.
- **Negative regression:** a full-weight pig still grades `A`.
