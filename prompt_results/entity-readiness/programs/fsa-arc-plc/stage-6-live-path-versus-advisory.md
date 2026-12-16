# Stage 6: Live path versus advisory

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `enroll_crp` is a registered leases-domain tool | `src/farmbench/tools/registry/leases.ts:2125` |
| Reachable | Phase `M/A/E`; owned parcel or leased parcel with an active lease id | `leases.ts:2131-2169` |
| Executed | `crpEnrollmentEffects` is called by the live handler and its result is returned to the agent | `leases.ts:2253-2258` |
| Effective | Helper output (plantable, insurance, rent-obligation acres, landlord standing, gate code) is a projection of the enrollment; the persisted effect is the `crp:<parcelId>` key | `programs.ts:729-759` |
| Observable | Tool `data.enrollmentEffects`; `get_programs` lists enrolled parcels | `leases.ts:2249-2259`; `observe.ts:1369-1400` |
| Settled | No cash at enrollment; rental is Night-only | `transfers-night.ts:349` |
| Repeatable | `ALREADY_ENROLLED` on a second enrollment | `leases.ts:2195-2201` |

## Trace and notes

- `crpEnrollmentEffects` has a production caller, so the "advisory-only" concern is resolved in current source.
- `allocateExtendedPrograms` is *not* a caller of `crpEnrollmentEffects`: it only maps extended-program definitions to decisions (`programs.ts:647-679`). Any document claiming otherwise is stale (F-05, Low).
- `postFsaArcPlc` filters elections to `arc_plc:` entries only (`programs.ts:1494-1503`), so no CRP cash can post through it.

Findings: F-05 (documentation).
