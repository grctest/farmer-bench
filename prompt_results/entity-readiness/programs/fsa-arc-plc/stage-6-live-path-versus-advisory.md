# Stage 6 — Live path versus advisory (`arc_plc`)

**Verdict: Fully functional for the named helpers.** `crpEnrollmentEffects` has a production, state-changing caller in `enroll_crp`, and `postFsaArcPlc` is wired at Night. `allocateExtendedPrograms` remains an advisory allocator with no production caller. One stale documentation sentence groups the two CRP/allocator helpers together as "advisory" (DOC-01). Evidence: **source-verified**; no runtime probe.

## Persona frame

Seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed). The CRP check is a boundary check only; scope stays on `arc_plc`.

## Claim / evidence matrix

| Claim | Source symbol | Evidence class | Gate |
|---|---|---|---|
| `crpEnrollmentEffects` has a production caller | `tools/registry/leases.ts#enroll_crp:2121+`, caller at `:2249` | source-verified | pass (resolved since prior audit) |
| `allocateExtendedPrograms` has no production caller | only barrel exports `public/engine.ts:279`, `public/engine-finance.ts:196` and `api-manifest.json:273` | source-verified + committed-artifact | pass (advisory by design) |
| `postFsaArcPlc` is wired at Night | `lending-night.ts:129` | source-verified | pass (resolved since prior audit) |
| `fsaEligibility` has a production caller despite stale docs | `tools/registry/programs.ts:1244` and `engine/programs.ts#fsaEligibilityForState:1068` | source-verified | pass |
| Doc claims both helpers are "published advisory" | `lat.md/information-programs.md#Programs:37` | source-verified (doc read) | **fail (DOC-01)** |
| Generic `apply_grant program_id=crp` redirects to `enroll_crp` | `tools/registry/programs.ts:520-544` (`UNSUPPORTED`, `enrollingTool:'enroll_crp'`, eligible parcels) | source-verified | pass |

## Complete trace

- **Public tool / action & exact schema.** `enroll_crp` (`tools/registry/leases.ts:2121-2125`: domain `leases`, action `enroll_crp`, phase `M/A/E`, generated schema with `parcelId` per committed-artifact key set). `apply_grant` (`programs.ts:506`) redirects CRP. No tool exposes `allocateExtendedPrograms` or `crpEnrollmentEffects` directly; both are helper functions.
- **Registration / availability predicate.** `enroll_crp` single-registered, no `available`/`prerequisite`; `apply_grant` likewise. Helpers are exported from the engine barrels only.
- **Handler.** `enroll_crp.invoke` calls `crpEnrollmentEffects(totalAcres, crpAcres, rented, landlordConsented, gates)` at `leases.ts:2249`, using the returned `plantableAcres`, `cropInsuranceAcres`, `rentObligationAcres`, `landlordStandingDelta` and `gateCode` to mutate parcel/field/landlord-standing state. `apply_grant` with `programId='crp'` returns `UNSUPPORTED` + `enrollingTool:'enroll_crp'` + program-eligible parcels (`:520-544`). `postFsaArcPlc` is reached at Night (Stage 5).
- **Engine mutation.** `crpEnrollmentEffects` itself is pure; its caller writes parcel-scoped CRP enrollment and acreage effects. `postFsaArcPlc` posts the ledger (Stage 5). `allocateExtendedPrograms` mutates nothing.
- **Scheduler / Night caller.** `postFsaArcPlc` from `lending-night.ts:129`. CRP rental posting is `transfers-night.ts#crpRentalNight` (docs `information-programs.md:37-41`); out of the `arc_plc` loop except for the helper boundary.
- **Persisted state & invariants.** Election/CRP markers in `programsState.applications`; no FSA-specific invariant found.
- **Observation / alert.** `get_programs` discloses `crp` parcels with contract length/payment month/deadline/enabling tool (`observe.ts:1375-1407`); ARC/PLC rows are at `:1330-1373`.
- **Ledger / NAV settlement.** CRP rental is a separate Night transfer; the ARC/PLC ledger posting is Stage 5. Advisory helpers touch no ledger.
- **Exact source symbols.** `programs.ts#crpEnrollmentEffects:755-785`, `#allocateExtendedPrograms:673-705`, `#fsaEligibility:350-382`; `leases.ts#enroll_crp:2121+` (caller `:2249`); `lending-night.ts:129`; `lat.md/information-programs.md#Programs:37`.
- **Evidence class.** Source-verified for code; committed-artifact for barrel/manifest exports; doc claim source-verified.

## Gates

- **Exposed / Reachable / Executed:** pass for `enroll_crp` and `postFsaArcPlc`; `allocateExtendedPrograms` is intentionally not a callable tool.
- **Effective:** pass — the CRP helper's output changes persisted acreage/standing in its production caller.
- **Observable / recoverable:** pass for the CRP redirect and `get_programs`; doc drift noted.
- **Settled / durable / Repeatable:** inherited from Stages 3–5 and 8; no stage-specific defect.

Open finding: DOC-01 (Low). No open High/Medium finding on this stage.
