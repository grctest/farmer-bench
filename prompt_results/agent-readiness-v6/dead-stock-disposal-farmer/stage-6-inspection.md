# Stage 6 — Inspection

Verdict: **partially functional**
Evidence: source-verified.

## Question
Do waste-duty sampling, inspection outcomes, notices/fines and live callers work, without assuming a published helper runs?

## Trace

| Element | Value |
|---|---|
| Public tools | `get_waste_status` (read); no inspection preview tool |
| Engine | `src/farmbench/engine/waste-service…` → `src/farmbench/engine/waste-system.ts#WASTE_DUTY_REGULATIONS` (line 772), `#wasteDutyCostCents` (153), `#pollutionLiabilityCents` (887), `#SPILL_RESPONSE_HOURS` (24, line 56), `#sampleWasteDutiesForInspection` (842), `#wasteInspectionOutcome` (1037), `#noticeFineCents` (403) |
| Night authority 1 | `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` (line 458) called from `src/farmbench/engine/finance/lending-night.ts:168`: missed-collection notices and per-spill penalty postings with once keys |
| Night authority 2 | `src/farmbench/engine/automation.ts#advanceWasteInspectionNight` (line 450) called from `runNightAutomations` (`automation.ts:549`): derives its own missed-duty set from collection lateness and uncontained spills, then `wasteInspectionOutcome` posts a liability and one `WASTE_INSPECTION` notice |
| Callers | `sampleWasteDutiesForInspection`/`wasteInspectionOutcome` are called only from the Night automation pass; no read-only preview exists |
| Persisted state | waste records, notices, ledger
| Ledger/NAV | `payOrAccrue` liability posts in the inspection pass
| Invariant | `src/farmbench/engine/state/invariants-waste.ts#assertWasteState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective **partial**; Observable **partial**; Settled **partial**; Repeatable pass.

## Gap (DS-04)
The two Night authorities evaluate the same underlying facts independently. Both can post for one missed collection or spill (one as per-spill penalty/notice, the other as sampled inspection liability), and neither exposes a preview the agent can read before the Night closes. Fix in [findings-and-fixes.md](findings-and-fixes.md).
