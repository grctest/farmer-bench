# Findings and fixes — swine

Counts: Critical 0 · High 0 · Medium 3 · Low 1.

Enhancement-pass counts (current source): Critical 0 · High 0 · Medium 1 · Low 3
(confirmed 1 · corrected 3 · invalidated 0 · new 0).

## Resolved since prior audit

No prior audit artifacts exist in this output directory (it was empty at start).

---

## P-01 (Medium, corrected scope) — Swine cannot claim any species chore, including universal mortality pickup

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

**Correction (enhancement pass):** the rejection at `species-husbandry.ts:288-292` is
confirmed exactly as described (source-verified), and no swine chore alerts are produced
because `speciesChoreAlerts` only iterates registered detail kinds. The impact wording "no
advertised recovery path" is incomplete: deadstock disposal is reachable through
`husbandry_task task=dispose` (`tools/registry/animal-care.ts:683-758`, `render` 5,000c or
`compost` 1,500c with a hot pile), which posts a disposal care record and clears the
disposal clock. The defect is therefore the advertised-but-rejected universal chore and
the missing swine chore seam, not the absence of any disposal path.

## P-02 (Medium -> Low) — Pork carcass grade ignores withdrawal and clinical sickness enforced by the processor gate

- **Severity:** Medium -> **Low** (latent seam; the sale gate is authoritative before any outlet prices)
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

**Correction (enhancement pass):** the code gap is real (`swineCarcassGradeForHerd`
`:382-390`; `swineCarcassGrade` `:357-379` also ignores welfare), but every live outlet
runs `livestockSaleGate` first (`tools/registry/markets.ts:1419`, `animal-care.ts:1293`),
which refuses clinical sickness, quarantine and withdrawal (`livestock-sale-gate.ts:405-692`),
and prices the lot only afterwards. No current mispricing path was found, so the severity is
re-graded to Low. **Improved fix:** apply the persisted truth inside the shared grade helpers
for all species (`swineCarcassGradeForHerd` `:382`, `sheepCarcassGradeForHerd` `:427`,
`calfCullGrade` callers) and add the welfare floor, rather than patching swine alone - the
same seam is reported canonically in 05-broilers B-01 and duplicated across the animal reports.

## P-03 (Medium -> Low) — Processor acceptance passes a caller-supplied carcass grade

- **Severity:** Medium -> **Low**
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

**Correction (enhancement pass):** same defect as 05-broilers B-01 (cross-report duplicate).
The grade is echoed in the result (`:1022`) but not used by `priceMultiplier`
(`:1014-1016`), and every live caller passes a state-derived grade
(`markets.ts:1644`, `registry-livestock-depth.ts:661,879`), so it is a latent contract
violation, hence Low.

## P-04 (Low) — Underweight demerit silently disabled if the swine market weight is missing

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

Re-verified: `livestock-processing.ts:357-379`; `COHORT_MARKET_WEIGHT_KG.swine = 140`
(`livestock-health.ts:282-287`), so the guard is live today (source-verified).

---

## New findings (enhancement pass)

None. The area was re-read around the cited symbols; the only additional gaps found (welfare
floor ignored by the grade helper, and the shared grade/gate mismatch for sheep) are the same
root cause as P-02 and are folded into its improved fix rather than duplicated.

## Enhancement pass summary

| ID | Disposition | Evidence |
|---|---|---|
| P-01 | Corrected (scope; Medium kept) | `species-husbandry.ts:288-292`; alternative `animal-care.ts:683-758` |
| P-02 | Corrected (Medium -> Low) | `livestock-processing.ts:357-390,964-998`; `markets.ts:1419`; `animal-care.ts:1293` |
| P-03 | Corrected (Medium -> Low; duplicate of 05 B-01) | `livestock-processing.ts:943-944,1014-1022`; `markets.ts:1644`; `registry-livestock-depth.ts:661,879` |
| P-04 | Confirmed | `livestock-processing.ts:357-379`; `livestock-health.ts:282-287` |

No finding was invalidated. Runtime remains not re-probed.
