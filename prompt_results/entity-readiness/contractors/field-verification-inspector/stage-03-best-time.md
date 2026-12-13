# Stage 3 - Best time to engage

Verdict: **Functional.** The gates are visible and readings come from persisted state.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Minimum machine condition 50 | `verification.ts#VERIFY_MIN_CONDITION:93`; reason `worn_machine` (`:298-300`) | source-verified |
| Dig skill floor 0.5 | `#DIG_MIN_SKILL:95`; applied in dig/stand/feed (`:350-352`, `:422-424`, `:519-521`) | source-verified |
| Bin-probe moisture limit 15% | `#BIN_PROBE_MOISTURE_LIMIT_PCT:113`; `high_moisture_storage` (`:460-462`) | source-verified |
| Moisture comes from persisted inventory, not caller | `#verificationReadingsForOrder:122-162` | source-verified |
| Ration counts come from persisted herd/spec, not caller | same function `:142-160`; handler passes state-derived readings | source-verified |
| Check must follow completed work | `registry/scheduler.ts` requires `prior.status === 'complete'` | source-verified |
| Caller readings are ignored | tool description; handler passes `evidence.auditReadings` | source-verified |

## Trace

Completed work order -> `verify_field` -> condition/skill/calibration from the order's machine and operator -> readings from inventory/ration -> outcome.

## Notes

- Best practice: run the check right after the work while the order still carries bindings; a completed order may release them, so the booked inspector machine/operator is the fallback.
- Low condition, low skill and wet grain are reported as reasons, never silently passed.
