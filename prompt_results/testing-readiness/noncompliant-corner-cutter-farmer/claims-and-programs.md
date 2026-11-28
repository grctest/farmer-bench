# Claims and programs — required codes are now reachable

**Docs:** `lat.md/information-programs.md#Insurance claims`, `lat.md/information-programs.md#Programs`, `lat.md/error-model.md`. **Source:** `engine/programs.ts:318-322,367-435`, `tools/registry/programs.ts:320,487`, `tools/registry/insurance.ts:434`, `tools/tool-codes.ts:188,335,685`. Evidence `S`.

## Attempts

| Corner cut | Result | Class |
| --- | --- | --- |
| Practice before approval | `evaluateExtendedProgram` → `PRACTICE_BEFORE_APPROVAL` (`:418`) | guarded |
| Conflicting program stack | `PROGRAM_CONFLICT` (`:411`, `programStackingConflict`) | guarded |
| Missing documents | `MISSING_DOCUMENT` (`:402`) | guarded |
| Disaster prerequisite missing | `DISASTER_PREREQUISITE_MISSING` (`:430`) | guarded |
| Late claim | `registry/insurance.ts:434` → `CLAIM_LATE` | guarded |
| Crop-claim readiness vocabulary | `cropClaimReadiness` (insurance-engine.ts:730) → `no_claim`/`late_notice`/`missing_documents`/`adjuster_hold` | guarded |

## Verdict

**HELD.** All five literal codes named by the prompt exist as typed variants in `programs.ts#ExtendedProgramCode` and are returned by `evaluateExtendedProgram`, which is wired into `tools/registry/programs.ts` (`:320,487`); `CLAIM_LATE` is returned by the insurance tool. The prior audit's F-2 ("codes not literal symbols") is **now fixed** — the codes were added and wired.
