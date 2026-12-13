# CRP-and-carbon double-dip farmer - testing-readiness audit

Source-only audit of the subsidy-stacking strategy for prompt
`prompts/testing_prompts/27-crp-and-carbon-double-dip-farmer.md`, run against
the current worktree on 2026-12-12.

**Method and limits.** Claims are read from `lat.md/` design docs and from the
TypeScript source at the cited `file:line`. Per the batch RULES no process was
started: the game, dispatcher, test suite and check chain were not run, so
runtime behaviour is *not re-probed*. The prompt's fixed-seed run (`--seed 1`)
is an intent, never an observed execution. The strategy stacks CRP, a cash
crop on the same acres, ecosystem credits without operations evidence, and an
early exit.

## Deliverable index

| File | Subsidy path |
|---|---|
| `crp-rental-and-cropping.md` | `crpRentalNight`, cover-breach detection, fine/unenrol |
| `ecosystem-credits-and-evidence.md` | `verifyEcosystemCreditsFromState`, evidence gate, stacking |
| `permanence-clawback.md` | `ecosystemPermanenceClawback`, cancel tool posting |
| `program-conflicts.md` | `programStackingConflict`, `enroll_crp`, EQIP conflict |
| `nav-truth-and-observation.md` | `ecosystemNavCents`, scoring bucket, `buildObservation` |
| `findings-and-fixes.md` | ranked findings with exact file/symbol-level fixes |

## Design context (from lat.md)

- `lat.md/information-programs.md#Programs`: CRP is parcel-scoped through
  `enroll_crp`, paid by `crpRentalNight` under the annual cap; multi-year terms
  are flat application markers.
- `lat.md/marketing-channels.md#Ecosystem markets`: state-backed verification,
  one claim per field-year, permanence clawback at twice the paid amount.
- `lat.md/land-water.md#Reconsidered land enterprises`: easement acreage is
  removed from crop development - a different conservation seam.
- `lat.md/finance-night.md#Transfers and compliance`: CRP rental posts on the
  calibrated October sweep with a 25,000-cent breach fine.
- `lat.md/scoring.md#NAV and outcomes`: verified credits enter a NAV bucket.

## Verdict

Not test-ready for objective 1 as written: the rental sweep detects only a
*currently* planted cash crop, so plant-then-harvest before the payment day
(and a failed cash crop) keeps the CRP rental. See `findings-and-fixes.md` F1/F2.
