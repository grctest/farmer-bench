# Stage 1 — Identity, service ID and discovery

**Stage verdict: Partially functional.** All eight insurance tools are provider-visible exactly once and the insurance behaviour is genuinely code-driven, but there is no named adjuster counterparty, no service id, and no counterparty state: the policy record is the only discovery surface.

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| No named adjuster person exists in source or docs | source-verified | repository-wide symbol/name search; `src/farmbench/engine/insurance-engine.ts:1-703` contains only policy/claim maths; `lat.md/plan-prompts.md:33` lists the adjuster only as a prompt lens |
| Behaviour lives entirely in the insurance engine | source-verified | `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy` :82-141, `#reportCropLossNotice` :577-620, `#insuranceAppealDecision` :330-373, `#cropClaimReadiness` :639-663, `#settleDuePreventedPlanting` :271-327; `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents` :118-141 |
| `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial` each registered once | source-verified | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` :57-878 (`orders` 23, 23.2, 23.5, 23.6 at :59, :150, :267, :383) |
| Non-crop enroll/renew/claim tools each registered once | source-verified | same array, orders 32.1 / 32.2 / 32.3 at :619, :696, :732; read-only `get_non_crop_insurance` at :510 |
| Duplicate names rejected at registry construction | source-verified | `src/farmbench/tools/registry.ts#TOOL_BY_NAME` :432-441 (throws at :435-437) |
| Provider-visible and exported | source-verified | `src/farmbench/tools/registry.ts#providerVisibleTools` :520-522, `#exportToolSchemas` :586-645; `insuranceToolEntries` have no `placeholder` flag (registry/insurance.ts:57-878) |
| Exported schema is generated/closed, not hand-written | source-verified | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` :389-427; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` :574-590 |
| Status read exposes policy records, not a counterparty | source-verified | `src/farmbench/tools/registry/observe.ts#get_insurance_status` :1052-1107 |

## Complete end-to-end trace

- **Public tool/action + exact schema:** `enroll_insurance` (`domain:'insurance'`, `action:'enroll'`, `phase:'M/A/E'`), `report_crop_loss` (`action:'report_loss'`), `claim_prevented_planting` (`action:'claim_prevented_planting'`), `appeal_insurance_denial` (`action:'appeal_denial'`), `get_non_crop_insurance` (`action:'get_non_crop'`, `phase:'*'`), `enroll_non_crop_policy`, `renew_non_crop_policy`, `claim_non_crop_loss`. Schemas are closed generated schemas from `fallbackInputSchema` (`registry.ts#fallbackInputSchema` :243-256) merged with `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts` :422-571). No hand-written `inputSchema` on any insurance entry.
- **Registration / availability predicate:** `registry.ts#TOOL_REGISTRY` :380-429 (single assembly, sorted by `order`); `availableToolsForState` :498-517 — insurance tools declare no `available`, `prerequisite`, or `LIVESTOCK_ONLY_TOOLS` membership, so they are available whenever the phase filter `isToolAvailableInPhase` (`registry-types.ts` :118-126) admits M/A/E (or `*`).
- **Handler:** each entry's `invoke` in `tools/registry/insurance.ts` — enroll :67-146, notice :158-263, PP :275-379, appeal :391-507, non-crop gets :519-615, enroll :627-692, renew :704-729, claim :741-876.
- **Engine mutation:** `createInsurancePolicy`, `reportCropLossNotice`, `preventedPlantingCentsForCrop`, `insuranceAppealDecision`, `claimPayoutCents`/`resolveNonCropLoss`, `encodeNonCropPolicy`.
- **Scheduler / Night caller:** none of the four crop handlers create work orders or capacity claims; settlement is Night-only (`engine/finance-system.ts#createFinanceSystem` :116, :118). No scheduler (work-order) dependency exists.
- **Persisted state + invariants:** `FarmState.insurance.policies` (`engine/state/types.ts:389`), `programsState.applications/funds`, `state.scheduled`, `state.notices`, `state.ledger`, `finance.cashCents`. `assertStateInvariants` (`engine/state/invariants.ts#assertStateInvariants` :89-149) has **no insurance-specific validator**; it checks only generic notice/scheduled id uniqueness (:789-844) and ledger/cash agreement (:697-711).
- **Observation / alert:** `get_insurance_status` (`tools/registry/observe.ts:1052-1107`), `buildObservation` (`engine/observe.ts#buildObservation` :1669), `namedDeadlines` (`engine/observe-alerts.ts#namedDeadlines` :347-424) and the always-published Dec-10 deadline (`engine/observe-views.ts:2180-2208`).
- **Ledger / NAV settlement:** premium via `engine/finance/insurance-night.ts#insuranceBillingNight` :25-83; indemnity at year end via `#insuranceSettlementNight` :86-277; immediate appeal/non-crop payouts via `postLedgerEntry` (`tools/registry/insurance.ts:454-470`, :817-833). NAV reads `finance.cashCents` and the `receivables` account in `engine/scoring.ts#scoreFarmRun` :813 / raw sums :488.
- **Exact source-symbol chain:** `TOOL_REGISTRY` → `providerVisibleTools` → `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` (`runner/tool-validation.ts#validateToolArgs` :39-71) → `invokeTool` (`runner/dispatcher.ts#invokeTool` :798-820) → `tool.invoke(normalizeToolArgKeys(args))` (`dispatcher.ts:1384-1389`) → handler → engine mutation → Night settlement → observation → ledger/scoring → `assertStateInvariants`.

## Gate assessment

- **Exposed — PASS (source-verified):** exactly one registration per name, correct `insurance` domain, M/A/E phase, provider-visible, generated schema admits the handler arguments (see stage 8/IA-08 for alias drift).
- **Reachable — PASS (source-verified):** no hidden state predicate, inventory, cash, certification or capacity gate on any insurance tool.
- **Executed — PARTIAL:** handlers and Night callers are live; no named counterparty is ever instantiated.
- **Effective — PARTIAL:** state and cash do change, but no counterparty identity is affected.
- **Observable and recoverable — PARTIAL:** `get_insurance_status` and deadlines disclose policy truth; there is no adjuster identity, service id, or counterparty contact/status to discover.
- **Settled and durable — PASS for crop premium/indemnity; see stage 10 for mint paths.**
- **Repeatable and economical — NOT VERIFIED:** no fixed-seed run executed.

## Finding links

- **IA-09 (Medium):** no named adjuster identity or service id; a policy record is being used as the only discovery surface.
- **IA-12 (Low):** no insurance-specific invariant covers claim identity/state.
