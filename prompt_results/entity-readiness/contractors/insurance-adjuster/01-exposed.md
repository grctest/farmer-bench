# Stage 1 — Exposed (identity, service ID, discovery)

Gate: **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration. Result: **Pass**, with one Low descriptor drift (INS-A5, recorded in findings-and-fixes.md). Numbered stage 1 is covered here.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Discovery descriptor names the adjuster service, Dale Ringwald, 1–7 day response band | `src/farmbench/engine/insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE` (lines 71–94): `id: 'farmbench:insurance-adjuster'`, `namedAdjuster.name: 'Dale Ringwald'`, `responseBandDays: {min:1,max:7}`, `domain: 'insurance'` | source-verified |
| Behavior is code-driven in the insurance engine | All claim mutation/read helpers live in `insurance-engine.ts`: `reportCropLossNotice`, `insuranceAppealDecision`, `cropClaimReadiness`, `indemnityCentsFromPolicy`, `settleDuePreventedPlanting`, `findInsuranceClaimDenial`; no provider/model branch | source-verified |
| `enroll_insurance` registered once, M/A/E, insurance domain | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` order 23 (`enroll_insurance`); `src/farmbench/tools/registry.ts` line 174 spreads the group once; `TOOL_BY_NAME` (lines 908–917) throws on any duplicate name | source-verified |
| `report_crop_loss` / `claim_prevented_planting` / `appeal_insurance_denial` registered once each | Same group, orders 23.2 / 23.5 / 23.6; all `domain:'insurance'`, `phase:'M/A/E'` | source-verified |
| Non-crop enroll / renew / claim / read registered once each | `get_non_crop_insurance` (32), `enroll_non_crop_policy` (32.1), `renew_non_crop_policy` (32.2), `claim_non_crop_loss` (32.3) | source-verified |
| `get_insurance_status` read registered once, phase `*` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` order 29; publishes `adjusterService: INSURANCE_ADJUSTER_SERVICE` (line 1257) | source-verified |
| Provider-visible + exported exactly once | `providerVisibleTools()` filters `TOOL_REGISTRY` + aliases through `isAgentAdmitted` (registry.ts 962–969); `exportToolSchemas()` maps the same set (1157–1171); no insurance tool sets `placeholder` or `agentSafe:false` | source-verified |
| Schemas admit handler args and required alternative | `src/farmbench/tools/input-schema-fallbacks.ts` common keys include `policyId`, `crop`, `action`, `acres`, `coverageLevel`, `insuredAcres`, `claimId`, `eventId`, `lossDay`, `reportedDay`, `evidenceComplete`, `deniedCents`, `windowDays` (lines 1242–1324); `REQUIRED_TOOL_ARGS.enroll_insurance = [['crop']]` (registry.ts line 582) | source-verified |
| Descriptor `expectedTools` omits the four non-crop tools | `INSURANCE_ADJUSTER_SERVICE.expectedTools` lists five crop/get tools only; no runtime check ties it to the registry | source-verified (INS-A5, Low) |

## Complete trace

- **Public tool/action & schema.** `enroll_insurance` (`action: enroll|cancel|renew` on one entry), `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `get_non_crop_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`, `claim_non_crop_loss`, `get_insurance_status`. Generated provider schemas come from `fallbackInputSchema` + `withRequiredArgs`; the only required alternative is `crop` on `enroll_insurance`. Handler aliases read by `stringArgAny`: `action|verb`, `lotId|lot_id`, `claimId|noticeId`, `eventId|event`, `incidentId|incident_id`, `policyId|policy_id` via `normalizeToolArgKeys`.
- **Registration / availability predicate.** Spread once into `orderedTools`; registry construction rejects duplicate names. No `available`/`prerequisite` gate on insurance tools, so they are provider-visible in every state and phase-gated to M/A/E (status tool `*`).
- **Handler.** `insuranceToolEntries` invoke functions (lines 173–1681 of `tools/registry/insurance.ts`).
- **Engine mutation.** Covered by [03-executed.md](03-executed.md) and [04-effective.md](04-effective.md).
- **Scheduler/Night caller.** Not triggered by registration; see [03-executed.md](03-executed.md).
- **Persisted state & invariants.** `InsurancePolicy` claim fields (`claimYearIndex`, `claimLossDay`, `claimReportedDay`, `claimNoticeMet`, `adjusterHoldUntilDay`, `claimDocumentsComplete`, `settledYear`, `settledCents`); guarded by `src/farmbench/engine/state/invariants-insurance.ts#assertInsuranceState` from the hub.
- **Observation/alert.** `get_insurance_status`; `observe-alerts.ts` insurance deadline rows (lines 705–758).
- **Ledger/NAV settlement.** Not part of the exposure gate; see [06-settled-durable.md](06-settled-durable.md).
- **Exact source symbols.** `insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE`, `PREVENTED_PLANTING_EVENT_IDS`, `INSURANCE_APPEAL_POLICY`; `tools/registry/insurance.ts#insuranceToolEntries`; `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`; `tools/registry/observe.ts#get_insurance_status`.

## Gate verdict

All exposure requirements pass: one registration per tool, correct domain/phase, provider-visible, schema admits the handler surface. INS-A5 is a documentation/parity drift in the descriptor, not an exposure failure.
