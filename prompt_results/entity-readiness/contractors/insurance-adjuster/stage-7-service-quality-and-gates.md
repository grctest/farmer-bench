# Stage 7 — Service quality and gates

**Stage verdict: Not functional.** The four appeal outcomes exist in the pure engine function, but the public appeal tool cannot reach any of them in a real season; the prevented-planting event-id gate is genuinely live for all seven advertised IDs.

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| Four distinct outcomes exist in `insuranceAppealDecision` | source-verified | `engine/insurance-engine.ts#InsuranceAppealReason` :253-257; `#insuranceAppealDecision` :330-373 (`not_denied` :343-350, `late` :351-358, `insufficient_evidence` :359-366, `accepted` :367-372) |
| Handler hard-codes `denied: true`, so `not_denied` is unreachable through the tool | source-verified | `tools/registry/insurance.ts:425-432` (`denied: true` at :427) |
| `evidenceComplete` is derived from persisted `policy.claimDocumentsComplete`, but that field can only be set true by `report_crop_loss` (which itself requires documents) | source-verified | `tools/registry/insurance.ts:430`; `engine/insurance-engine.ts:609`, :653-655; `tools/registry/insurance.ts:181-197` |
| `INSURANCE_CLAIM_DENIED` notice is never emitted anywhere in source | source-verified | only definition/parse in `engine/insurance-engine.ts:376,406`; no writer in `src/`; settlement emits `INSURANCE_CLAIM_BLOCKED`, `INSURANCE_FRAUD`, `INSURANCE_COVERAGE_VOID` (`engine/finance/insurance-night.ts:171,210,233`) |
| Fallback denial requires a year-end `INSURANCE_CLAIM_BLOCKED`/`INSURANCE_FRAUD` notice, which is written at day-365 Night (non-interactive) | source-verified | `engine/insurance-engine.ts:492-515`; `engine/finance/insurance-night.ts:95-97,217-239`; `runner/dispatcher.ts:1015-1035` |
| Appeal clock is anchored to loss day, not denial day; a day-365 appeal is `late` for any loss before day 305 | source-verified | `tools/registry/insurance.ts:428-431`; `engine/insurance-engine.ts:341-357` |
| `INSURANCE_COVERAGE_VOID` denials are unappealable | source-verified | `engine/finance/insurance-night.ts:192-216`; `engine/insurance-engine.ts:498-505` only matches BLOCKED/FRAUD |
| All seven PP event IDs exist in the live event catalog with nonzero probability | source-verified | `engine/insurance-engine.ts#PREVENTED_PLANTING_EVENT_IDS` :30-38; `src/farmbench/catalog/data/events/events.json` ids `flood`, `drought`, `frost`, `hail`, `cold_snap`, `winter_storm`, `heat_wave` with probabilities 0.08/0.12/0.18/0.20/0.16/0.12/0.15 |
| PP gate checks an active, in-window event plus filed acreage and acres bounds | source-verified | `tools/registry/insurance.ts:289-331` |
| PP gate does not verify that planting was actually prevented on a field | source-verified | `tools/registry/insurance.ts:275-361` (no field/crop-stand check) |
| A granted appeal cannot be granted twice | source-verified | `engine/insurance-engine.ts#insuranceAppealAlreadyGranted` :518-527; `tools/registry/insurance.ts:416-422` |

## Complete end-to-end trace

- **Public tool/action + exact schema:** `appeal_insurance_denial` (`policyId`, `claimId`/`noticeId`), `claim_prevented_planting` (`policyId`, `eventId`, `acres`).
- **Registration / availability predicate:** M/A/E, no predicate, one registration each (`insurance.ts:383,267`).
- **Handler:** appeal :391-507; PP :275-379.
- **Engine mutation:** `insuranceAppealDecision`, `postLedgerEntry` on overturn; PP `scheduled` item with `PREVENTED_PLANTING_KIND`.
- **Scheduler / Night caller:** appeal is a synchronous immediate posting (no Night); PP Night settlement via `settleDuePreventedPlanting` in `settlementSweepsNight` (`lending-night.ts:101`).
- **Persisted state + invariants:** denial/filing/grant notices, policy claim fields, scheduled items, ledger/cash; no invariant on appeal reason or denial identity.
- **Observation / alert:** appeal result carries `reason`, `paidCents`, `deadlineDay`, `overturned` (`insurance.ts:447-451,499-505`); no notice-to-appeal enabling tool in `observe-alerts.ts:1495-1547`; PP result carries `eventId`, `crop`, `indemnityCents`, `scheduledId` (`insurance.ts:363-377`).
- **Ledger / NAV settlement:** appeal `cash`/`other_income` posting at `insurance.ts:454-470`; PP posting at `insurance-engine.ts:286-302`; both reconcile cash at `accountBalanceCents`.
- **Exact source symbols:** `TOOL_REGISTRY` → `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → `normalizeToolArgKeys` → `appeal_insurance_denial`/`claim_prevented_planting` → `findInsuranceClaimDenial`/`insuranceAppealDecision`/`PREVENTED_PLANTING_EVENT_IDS`/`PreventedPlantingCentsForCrop` → Night `insuranceSettlementNight`/`settlementSweepsNight` → `buildObservation` → `postLedgerEntry` → `scoreFarmRun` → `assertStateInvariants`.

## Gate assessment

- **Exposed — PASS** (both tools once, provider-visible).
- **Reachable — PARTIAL:** PP is reachable given a policy, active qualifying event and acreage report; appeal is not reachable in a normal season.
- **Executed — PARTIAL:** PP executes and settles; appeal never produces a successful payout.
- **Effective — PARTIAL:** PP gate turns on real event state; appeal outcome does not turn on agent evidence.
- **Observable and recoverable — PARTIAL:** no denial notice points to the appeal tool.
- **Settled and durable — PARTIAL:** PP pays once per scheduled item but is repeatable (IA-03).
- **Repeatable and economical — NOT VERIFIED.**

## Finding links

- **IA-04 (High):** appeal mechanic effectively dead / window mis-anchored / `not_denied` unreachable.
- **IA-03 (Critical):** PP indemnity repeatable.
- **IA-15 (Medium):** `insufficient_evidence` outcome unreachable through the public tool because evidence is forced true.
