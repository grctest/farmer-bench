# Stage 6: Live path versus advisory

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `enroll_crp` registered in leases | `leases.ts:2125` |
| Reachable | See stage 2 | `leases.ts:2144-2192` |
| Executed | `crpEnrollmentEffects` called by the live handler | `leases.ts:2253-2258` |
| Effective | Persisted effect is the `crp:<parcelId>` key consumed by Night and planting checks | `programs.ts:246-258`; `registry-work-order-planting.ts:851` |
| Observable | Helper output returned in tool data | `leases.ts:2249-2259` |
| Settled | No cash at enrollment | same |
| Repeatable | Enrollment conflict and duplicate guards | `leases.ts:2195-2220` |

## Trace and notes

- The helper boundary is correct: `crpEnrollmentEffects` is live via `enroll_crp`; `allocateExtendedPrograms` (`programs.ts:647`) is an advisory allocator for extended programs and has no CRP caller. Any documentation that says otherwise is stale (F-05).
- `apply_grant` redirecting `crp` to `enroll_crp` is intentional and returns `UNSUPPORTED` with `enrollingTool` plus eligible parcels (`programs.ts:529-546`).

Findings: F-05 (documentation, shared with the ARC/PLC audit).
