# Stage 2 - Inspection

`underwriterInspection` must gate coverage on a real inspection with a specific enabling tool.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | **Fail** | No registered tool exposes `underwriterInspection` or `inspectNonCropPolicy`; `grep` finds only the definitions and public barrel exports. | source-verified |
| Reachable | **Fail** | No handler, work order or Night pass calls `inspectNonCropPolicy`. | source-verified |
| Executed | **Fail** | The helper is not executed in a live path. | source-verified |
| Effective | **Fail** | Premium uplift/exclusions never reach a policy or claim. | source-verified |
| Observable/recoverable | **Fail** | No inspection status or enabling tool is disclosed. | source-verified |
| Settled/durable | **Fail** | `nonCropInspectionKey` is never persisted. | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tool/schema: none.
- Registration/availability: none.
- Handler: `inspectNonCropPolicy` at `src/farmbench/engine/non-crop-insurance.ts:307`.
- Engine mutation: would produce `UnderwriterInspection` (`non-crop-insurance.ts:274-296`), but no caller writes it.
- Scheduler/Night caller: none found.
- Persisted state/invariants: `nonCropInspectionKey` (`non-crop-insurance.ts:299`) is defined but unused.
- Observation/alert: none.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/non-crop-insurance.ts#underwriterInspection`.
- Evidence class: source-verified.

## Stage verdict

**Not functional.** INS-02: the inspection is a helper with no live caller, so it is not an implemented loop. Runtime not re-probed.
