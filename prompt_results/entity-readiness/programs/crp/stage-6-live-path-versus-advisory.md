# Stage 6 — Live path versus advisory

Verify `crpEnrollmentEffects` has a production caller (`enroll_crp` in `src/farmbench/tools/registry/leases.ts`), and that any doc claiming `allocateExtendedPrograms` routes through it is flagged as stale.

## Evidence matrix

| Helper | Production callers in `src/` | Live? | Evidence class |
|---|---|---|---|
| `crpEnrollmentEffects` | `enroll_crp` (`src/farmbench/tools/registry/leases.ts:2585`) | **yes — live caller** | source-verified |
| `crpEnrollmentGateCode` | called only from `crpEnrollmentEffects` (never with real gate inputs) | **dead during live use** | source-verified |
| `allocateExtendedPrograms` | public barrels only (`public/engine.ts`, `public/engine-finance.ts`); **no tool handler** | **advisory only** | source-verified |
| `crpCatalogParcelEligible` | identifier count 1 (declaration only) | **dead** | source-verified |
| `crpContractYears` | identifier count 1 (declaration only) | **dead** | source-verified |
| `crpConservationConflict` | `ecosystem-markets.ts`, `advanced-systems.ts`, `financial-lifecycle.ts`, `programs.ts` (tool) | **live** | source-verified |
| `crpPaidKey` / `crpPaidForYear` | `transfers-night.ts`, `programs.ts` | **live** | source-verified |

## Doc check

- `lat.md/information-programs.md` describes `allocateExtendedPrograms` and `crpEnrollmentEffects` as "published advisory helpers" and states that live CRP enrollment is parcel-scoped through `enroll_crp`, paid by `crpRentalNight` at the calibrated band rate under the published annual cap, with generic `apply_grant` submissions redirecting to that tool. **No current doc claims `allocateExtendedPrograms` routes through `crpEnrollmentEffects`.** Nothing was found to flag as stale on that point. (`source-verified`)
- One stale *tool-level* claim remains: the `enroll_crp` description says "pays a provisional annual rental and blocks cash-crop planting while enrolled" — neither is true now (see CR-12). (`source-verified`)

## End-to-end trace

- **Public tool / action**: `enroll_crp` (leases, M/A/E) — only live writer of a `crp:` application.
- **Registration / availability**: single registry entry; the `apply_grant` CRP redirect is `UNSUPPORTED` with `enrollingTool` and `eligibleParcels` (intentional, not a dead capability).
- **Handler**: `enroll_crp` → reads `crpEnrollmentEffects` → state write.
- **Engine mutation**: `programsState.applications`, optional `leases.agreements[].conservationRestriction`.
- **Scheduler / Night caller**: `crpRentalNight` consumes the persisted key (stage 5).
- **Persisted state / invariants**: the helper's return value is *not* persisted; `assertProgramsState` validates the key only.
- **Observation / alert**: `get_programs` CRP block (enrolled only).
- **Ledger / NAV settlement**: none from the helper.
- **Exact source symbols**: `crpEnrollmentEffects`, `allocateExtendedPrograms`, `crpEnrollmentGateCode`, `crpCatalogParcelEligible`, `crpConservationConflict`.

## Stage verdict

**Fully functional for the specific check in this stage.** `crpEnrollmentEffects` has a real production caller (`enroll_crp`) and is not merely advisory; `allocateExtendedPrograms` has no production route, is correctly described as advisory, and no doc claims otherwise. The advisory-only caveats are the unused `crpCatalogParcelEligible`/`crpContractYears` helpers and the unreachable gate vocabulary.
