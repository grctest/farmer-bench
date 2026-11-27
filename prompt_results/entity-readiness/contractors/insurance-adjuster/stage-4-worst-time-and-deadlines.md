# Stage 4: Worst time and deadline consequences

Checks late-notice codes, block reasons and 60-day appeal enforcement.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `insuranceToolEntries`: `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `get_non_crop_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`, `claim_non_crop_loss`, `get_insurance_status`. |
| Exported schema | Generated fallback schemas (no hand-written entries found in `insurance.ts`) admit policyId, claimId, noticeId, lossDay, reportedDay, evidence keys via `COMMON_TOOL_ARG_KEYS`; caller date/amount/evidence overrides are echoed in `ignoredArgs`. |
| Registration / availability | Each entry spread once into `TOOL_REGISTRY`; `TOOL_BY_NAME` duplicate guard; `get_insurance_status` phase '*' via observe group, mutations phase M/A/E. |
| Handler | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`; engine authority `src/farmbench/engine/insurance-engine.ts` and `src/farmbench/engine/non-crop-insurance.ts`. |
| Engine mutation | `report_crop_loss` writes claim fields on the policy plus a notice id; appeal grants post a cash/other_income ledger pair; year-end settlement writes settledYear/settledCents and indemnity entries. |
| Scheduler / Night caller | `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` runs only on day 365; `insuranceBillingNight` bills on premiumDueDay; claim readiness is checked there. |
| Persisted state / invariants | `state.insurance.policies` plus notices; `assertInsuranceState` in `invariants-insurance.ts` validates claim days, hold bounds and paid-claim prerequisites; reached from `assertStateInvariants`. |
| Observation / alert | `get_insurance_status` reports policies, totals, decoded non-crop policies, claim counts and `adjusterService: INSURANCE_ADJUSTER_SERVICE` (`observe.ts:1198`); notice codes carry enabling tools (`observe-alerts.ts:2291-2292`). |
| Ledger / NAV settlement | `postLedgerEntry` posts indemnity (`insurance` credit / `cash` debit at year end) and appeal payout (`other_income` credit / `cash` debit); cash recomputed from ledger. |
| Exact source symbols | `insurance.ts#report_crop_loss#appeal_insurance_denial`; `insurance-engine.ts#cropClaimReadiness#insuranceAppealDecision`; `observe-alerts.ts#NOTICE_TOOL_BY_CODE` |

## Stage-specific reality

Late notice returns tool code `CLAIM_LATE` and notice code `INSURANCE_CLAIM_LATE` (`insurance.ts:423-434`), not the prompt's `CLAIM_LATE` notice (M-1). `cropClaimReadiness` yields named block reasons `no_claim`, `late_notice`, `missing_documents`, `adjuster_hold` (`insurance-engine.ts:713-757`); denial notices use `INSURANCE_CLAIM_BLOCKED`/`INSURANCE_CLAIM_DENIED` and map to `appeal_insurance_denial` (`observe-alerts.ts:2291-2292`). `insuranceAppealDecision` returns `not_denied`, `late`, `insufficient_evidence`, `accepted` with a 60-day window (`insurance-engine.ts:406-450`); the tool anchors `lossDay` on the denial notice day (`insurance.ts:639`) — M-2.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Late/blocked codes emitted by real gates | insurance.ts:423-450; insurance-engine.ts:713-757 | source-verified | full |
| Notice code label differs from prompt | insurance.ts:423-434 | source-verified | partial — M-1 |
| Appeal window anchored on denial day | insurance.ts:634-647 | source-verified | partial — M-2 |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | full |
| Observable | full |
| Settled | full |
| Repeatable | source-only |

## Findings

M-1, M-2

## Stage verdict

Consequences are defined and non-destructive; two label/anchor differences are recorded.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
