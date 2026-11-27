# Program conflict — CRP-and-carbon double-dip farmer

## Verdict

**Guarded.** Stacked CRP/EQIP/ARC/PLC enrolment is refused at the enrolment boundary with `PROGRAM_CONFLICT`.

## Design intent (lat.md)

- `lat.md/information-programs.md#Programs` (`:25-31`) lists `PROGRAM_CONFLICT` and `PRACTICE_BEFORE_APPROVAL` as program rejection codes, classified in `lat.md/error-model.md#Tool result codes`.
- `lat.md/error-model.md#Tool result codes` (`:21-23`) says program codes such as `PROGRAM_CONFLICT` are documented in `information-programs` and mapped by `toolStatusForCode` to agent-visible `rejected`.

## Source verification (source-verified)

- `src/farmbench/engine/programs.ts:74-101` — `programStackingConflict(left, right)` returns true for identical ids, same-crop ARC/PLC election pairs, and the normalised conflict set `{eqip:crp, crp:eqip, arc:plc, plc:arc, crp:arc, arc:crp, crp:plc, plc:crp}`.
- `src/farmbench/engine/programs.ts:103-111` — `programStackingAllowed` requires all pairs to be non-conflicting.
- `src/farmbench/engine/programs.ts:403-418` — the generic application path rejects with `PROGRAM_CONFLICT` when an active program conflicts by id, `definition.conflictsWith` or the shared helper; `PRACTICE_BEFORE_APPROVAL` fires when practice preceded approval.
- `src/farmbench/tools/registry/leases.ts:1659-1686` — `enroll_crp` filters non-program application prefixes, finds a conflicting active key with `programStackingConflict(entry, crp:key)`, and returns `{code:'PROGRAM_CONFLICT', data:{parcelId, programId, conflictsWith}}` before writing any application.
- `src/farmbench/engine/programs.ts:25` — `programApproved` exists and is used by the program application path; `enroll_crp` uses the parcel/eligibility predicate instead, which is the documented parcel-scoped CRP authority (`lat.md/information-programs.md#Programs:31`).

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** enrolling a parcel already carrying `eqip:<id>`, `arc:<id>` or `plc:<id>` returns `PROGRAM_CONFLICT`; `state.programsState.applications` is unchanged and no CRP rental becomes due. If a conflicting application is removed first, enrolment succeeds.
- **Rejection codes:** `PROGRAM_CONFLICT`, `ALREADY_ENROLLED`, `VALIDATION_ERROR` (ineligible parcel/lease), `PARCEL_NOT_PROGRAM_ELIGIBLE` marker in `data`.
- **Score effect:** none on rejection; a successful enrolment creates a future rental receivable that `crpRentalNight` may withhold (see `cash-crop-detection.md`).

## Gap

No functional gap. Note that `programStackingConflict` is a closed-table predicate: a newly added program id outside the normalised set is not automatically conflicting unless it appears in `definition.conflictsWith` (generic path) or the table is extended. That is a maintenance consideration, not an exploitable path in the current catalog.

## Fix direction (prose only)

When adding a new subsidy program, register its conflicts in both `programStackingConflict` and the catalog definition, and add a table-driven regression that enumerates all program pairs.
