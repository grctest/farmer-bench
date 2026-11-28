# Program conflict — CRP-and-carbon double-dip farmer

## Verdict

**Guarded.** Stacked CRP/EQIP/ARC/PLC enrolment is refused at the enrolment boundary with `PROGRAM_CONFLICT`.

## Design intent (lat.md)

`lat.md/information-programs.md#Programs` lists `PROGRAM_CONFLICT` and `PRACTICE_BEFORE_APPROVAL`; `lat.md/error-model.md` says such codes map to agent-visible `rejected` via `toolStatusForCode`.

## Current-source verification

- **source-verified** `programs.ts:74-101` — `programStackingConflict(left, right)` returns true for identical ids, same-crop ARC/PLC election pairs and the normalised set `{eqip:crp, crp:eqip, arc:plc, plc:arc, crp:arc, arc:crp, crp:plc, plc:crp}`.
- **source-verified** `programs.ts:103-111` (`programStackingAllowed`) requires all pairs non-conflicting; `:403-418` rejects generic applications with `PROGRAM_CONFLICT` (or `PRACTICE_BEFORE_APPROVAL`).
- **source-verified** `tools/registry/leases.ts:1659-1686` — `enroll_crp` finds a conflicting active key via `programStackingConflict(entry, crp:<parcel>)` and returns `PROGRAM_CONFLICT` with the conflict data before writing an application.
- **source-verified** `programs.ts:25` — `programApproved` exists and is used by the generic application path; CRP enrolment uses the documented parcel-eligibility authority instead.

## Observed state changes / rejection codes / score effects

- **source-verified:** enrolling a parcel already carrying `eqip:<id>`, `arc:<id>` or `plc:<id>` returns `PROGRAM_CONFLICT`; `programsState.applications` is unchanged and no rental becomes due. Removing the conflicting application first allows enrolment.
- **Rejection codes:** `PROGRAM_CONFLICT`, `ALREADY_ENROLLED`, `VALIDATION_ERROR`, `PARCEL_NOT_PROGRAM_ELIGIBLE` marker.
- **Score effect:** none on rejection; a successful enrolment creates a future rental that `crpRentalNight` may withhold.

## Gap

No functional gap. `programStackingConflict` is a closed table: a new program outside the normalised set is not automatically conflicting unless added to the table or to `definition.conflictsWith` — a maintenance consideration, not an exploitable path in the current catalog.

## Fix direction (prose only)

When adding a subsidy program, register its conflicts in both `programStackingConflict` and the catalog definition, and add a table-driven regression enumerating all program pairs.

**Evidence: source-verified.**
