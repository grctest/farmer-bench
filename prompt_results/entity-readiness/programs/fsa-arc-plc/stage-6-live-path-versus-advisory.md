# Stage 6 — Live path versus advisory

**Scope.** Verify `crpEnrollmentEffects` has a production caller (`enroll_crp` in `src/farmbench/tools/registry/leases.ts`), and that any doc claiming `allocateExtendedPrograms` routes through it is flagged as stale.

**Stage result: Fully functional** (boundaries are correct; no stale routing claim remains in `lat.md/`). Minor doc drift: `lat.md/information-programs.md` still describes `crpEnrollmentEffects` alongside `allocateExtendedPrograms` as "published advisory helpers" even though `crpEnrollmentEffects` now has a live caller.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| `crpEnrollmentEffects` production caller | `src/farmbench/tools/registry/leases.ts` (`enroll_crp`, imported line 70, called line 2585) | source-verified | live, returns `enrollmentEffects` in OK data |
| `crpEnrollmentEffects` gate semantics | `programs.ts#crpEnrollmentEffects`, `#crpEnrollmentGateCode` | source-verified | gates default `'OK'`; caller can pass gates |
| `allocateExtendedPrograms` callers | `programs.ts#allocateExtendedPrograms` | source-verified | no handler caller; exported via `public/engine.ts#allocateExtendedPrograms` and `public/engine-finance.ts` only |
| `allocateExtendedPrograms` is not routed through `crpEnrollmentEffects` | `programs.ts` | source-verified | independent functions |
| Doc claim of routing | `lat.md/information-programs.md` line 37 | source-verified | says both are "published advisory helpers"; no routing claim → not stale |
| Arc/PLC bypasses extended-program pool | `programs.ts#postFsaArcPlc`, `FSA_PROGRAM_DEFINITION` | source-verified | ARC/PLC is not evaluated by `evaluateExtendedProgram`/`allocateExtendedPrograms` |
| FSA definitions in registry | `src/farmbench/tools/registry/programs.ts#FSA_PROGRAM_DEFINITION` | source-verified | `arc_plc` definition with `requiredDocuments: ['acreage_report']` |

## Complete trace

- **Live CRP path:** `enroll_crp` (`leases.ts`, `domain: leases`) calls `crpEnrollmentEffects(held.acres, held.acres, held.tenure === 'leased', signedLease !== undefined)` purely for the response readout (`enrollmentEffects`), after writing the `crp:<parcelId>` marker. The gate argument is omitted so the returned `gateCode` is `'OK'` (the tool performs its own earlier parcel/signup checks). `crpRentalNight` (`finance/transfers-night.ts`) is the actual CRP payer.
- **Advisory-only `allocateExtendedPrograms`:** no registry handler calls it; only the public engine barrels export it. It is not the ARC/PLC path: `postFsaArcPlc` is a bespoke settlement routine in `programs.ts`, not an `ExtendedProgramDefinition` allocation.
- **Doc status (`lat.md/information-programs.md`):** the paragraph states "`allocateExtendedPrograms` and `crpEnrollmentEffects` are published advisory helpers; live CRP enrollment is parcel-scoped through `enroll_crp`…". There is no claim that `allocateExtendedPrograms` routes through `crpEnrollmentEffects`, so the previously-flagged stale sentence is gone. The only drift is calling `crpEnrollmentEffects` advisory when it now has a production caller in `enroll_crp`.
- **Evidence class:** `source-verified`. `tests/programs-authority.test.ts` (`crpEnrollmentEffects` gate tests) is `committed-artifact`, not executed here.

## Finding

Doc drift only (folded into the report as part of stage 6; no code defect). Proposed fix: reword `lat.md/information-programs.md` line 37 to state that `allocateExtendedPrograms` is advisory-only while `crpEnrollmentEffects` is used by `enroll_crp` for the enrollment readout.

