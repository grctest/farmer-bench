# Stage 1: Identity, service ID and discovery

Checks that no named person is implied and that every crop/non-crop tool is exposed once.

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
| Exact source symbols | `insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE`; `tools/registry/insurance.ts#insuranceToolEntries`; `tools/registry/observe.ts#get_insurance_status` |

## Stage-specific reality

`INSURANCE_ADJUSTER_SERVICE` (`insurance-engine.ts:64-81`) publishes id `farmbench:insurance-adjuster`, `standingNeutral: true`, evidence requirements and `expectedTools`; it is surfaced by `get_insurance_status` (`tools/registry/observe.ts:1198`). The nine insurance tools are registered once each (`insurance.ts:66-1199`). No named adjuster person or catalog row exists (H-1: descriptor, not a provider identity).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| No named adjuster person | repo-wide scan; insurance-engine.ts:64-81 | source-verified | full |
| Nine tools registered once | insurance.ts:66-1199 | source-verified | full |
| Service identity discoverable at status | observe.ts:1198 | source-verified | partial — H-1 |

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

H-1

## Stage verdict

The relationship is code-driven and the descriptor is visible, but it is a service label rather than a named counterparty.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
