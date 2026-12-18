# Stage 9 — Interaction with fields, herds, machines and staff

**Verdict: Pass with findings.** Checks read field work orders, herd ration specs, machine condition/calibration and worker skill; they create no field-work order of their own except a proposed replant cure, but they do accrue checker labour. Two evidence-source details are weak (VER-M3, VER-L1).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Reads field work-order effect data | `scheduler.ts:810`; `verification.ts#verificationEvidenceForState:225-250` | source-verified |
| Binds no new field-work order; only a `-V` audit order + proposed replant cure | `scheduler.ts:846-854, 964-1003` | source-verified |
| Reads machine condition/calibration from persisted machine | `verification.ts#verificationResourcesForOrder:175-209` | source-verified |
| Reads operator skill from persisted workers; accrues checker pay/fatigue | `verification.ts:181-189`; `scheduler.ts:924-948` | source-verified |
| Feed audit reads persisted herd ration/spec, not caller | `verification.ts#verificationReadingsForOrder:140-158` | source-verified |
| Bin probe reads first inventory lot matching crop | `verification.ts:125-139` | source-verified |
| Spray-card/feed records from persisted log | `verification.ts#verificationEvidenceForState:235-249`; `operations-log.ts#loggedWorkOrderIdsFor:175-187` | source-verified |
| Declared caller reading args silently discarded | `scheduler.ts:650-657, 1144-1169`; `tool-validation.ts#unsupportedToolArgs:134-160` | source-verified |
| Bin spoil dock mutates inventory lot value | `scheduler.ts:1056-1078` | source-verified |

## Complete trace

- **Tool/action & schema:** `verify_field` (stage 1).
- **Registration/availability:** as stage 1.
- **Handler:** field lookup (`UNKNOWN_FIELD`, `:825-834`), zone scoping (`:684-700`), checker pay (`:924-948`), downstream (`:956-1107`).
- **Engine mutation:** `evaluateVerificationCheck` is pure over state; mutations are confined to the handler (ledger, inventory value, neighbour standing on failed spray card at `:1004-1027`, work orders, outcomes). No direct crop-stand or herd-state mutation; the replant cure is a proposal, not an applied stand change.
- **Scheduler/Night:** `-V` order completed inline; proposed replant not activated here.
- **Persistence/invariants:** outcomes and work orders validated by the hub; inventory value dock keeps lot value positive (`Math.max(1, …)` cut).
- **Observation/alert:** result data reports `spoilageDockedCents`, `followUpOrderId`, `downstreamCode`.
- **Ledger/NAV:** ration correction and recalibration postings; inventory dock changes NAV inventory bucket directly.
- **Evidence class:** source-verified.

## Findings

- VER-M3 (Medium): first-match lot selection for bin-probe moisture.
- VER-L1 (Low): caller reading args declared but not echoed in `ignoredArgs`.
