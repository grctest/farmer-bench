# Stage 6 — Inspection (dead-stock farmer)

**Stage verdict: Partially functional.** Waste-duty sampling, inspection outcome, notices and fines are implemented and have a live Night caller, but there is no agent-facing trigger or preview (DS-04).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Duty regulations, cost, pollution liability | `WASTE_DUTY_REGULATIONS:552`, `wasteDutyCostCents:142`, `pollutionLiabilityCents:656` (`engine/waste-system.ts`) | source-verified | pass |
| Sampling and outcome helper | `sampleWasteDutiesForInspection:622`, `wasteInspectionOutcome:687` | source-verified | pass |
| Live caller | sole caller `engine/automation.ts:320` | source-verified | pass |
| No agent-facing preview / trigger | no read tool calls `wasteInspectionOutcome` | source-verified | DS-04 (Medium) |
| Unique notices / bounded records | `uniqueNoticeId` (`core/ids.ts`), waste cap | source-verified | pass |

## Complete trace

- **Public tools:** `get_waste_status` (read); no `inspect_waste` preview tool exists.
- **Registration / availability:** waste read tools in registry; n/a for the automation caller.
- **Handler → engine:** automation Night pass (`automation.ts:320`) → `sampleWasteDutiesForInspection:622` → `wasteInspectionOutcome:687` → notice/fine via `noticeFineCents:291`.
- **Scheduler / Night caller:** `engine/automation.ts` Night pass (confirmed live caller).
- **Persisted state / invariants:** waste duty records; bounded notices; `assertWasteState`, `assertStateInvariants:115`.
- **Observation / alert:** notice list emits missed duties; no preview of expected fine before commit.
- **Ledger / NAV:** fine posts when inspection finds missed duties.
- **Repeatability:** scheduled collection/inspection repeats nightly.

**DS-04 (Medium):** add a read-only `inspect_waste` preview that runs `wasteInspectionOutcome` on cloned state and reports sampled duties and expected liability. Positive: preview shows sampled duties and expected fine before committing. Negative: a clean farm preview returns no missed duties and zero liability.
