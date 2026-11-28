# Stage 6 — Live path versus advisory

Checks the prompt's advisory/CRP-helper boundary claims against current source.

| Claim | Evidence | Class |
|---|---|---|
| `crpEnrollmentEffects` has a production caller | `tools/registry/leases.ts#enroll_crp:1719` calls it in the handler result — prompt premise false | source-verified |
| `allocateExtendedPrograms` exported but not the ARC/PLC path | `engine/programs.ts:463`; ARC/PLC settlement uses `postFsaArcPlc`, not this allocator | source-verified |
| CRP payment does not route through `postFsaArcPlc` | filter only `arc_plc:` keys (`programs.ts:1222-1225`); CRP paid by `finance/transfers-night.ts:285-414` | source-verified |
| Doc claim resolved | prompt's "no production caller" is now-fixed | source-verified |

**Trace:** `enroll_crp` → `crpEnrollmentEffects` (disclosure) → `crp:*` applications → Night CRP sweep (separate authority).
**Verdict:** PASS — both prompt premises about absent callers are stale.
