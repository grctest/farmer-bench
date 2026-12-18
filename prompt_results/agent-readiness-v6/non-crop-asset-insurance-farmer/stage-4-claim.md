# Stage 4 — Claim (notice, coinsurance, indemnity)

**Question.** Do `claimNoticeMet` and `coinsurancePayoutCents` compute one payout from
persisted policy state and loss, with underinsurance applied, disclosed to the agent,
and posted to cash/NAV once?

**Answer. Partial.** The maths is live and correct in isolation, the handler posts one
indemnity to cash/NAV with a settled-claim marker, and a late claim fails closed. But
the **claim tool's exported schema omits `policy_id`** (NCAI-03), the read-back tool
omits it too (NCAI-02), and the loss basis is unbound/containment-blind (NCAI-06)
with no annual aggregate (NCAI-09). **Stage partial.**

## Gate classification

| Gate | Status | Basis |
| --- | --- | --- |
| Exposed | FAIL | `claim_non_crop_loss` is registered but its `inputSchema.properties` lacks `policy_id`; a schema-driven call resolves `UNKNOWN_POLICY`. **source-verified** (static schema export). |
| Reachable | PARTIAL | A caller who guesses the undeclared `policy_id` passes domain-wide validation, but the provider cannot see it; notice/asset preconditions remain. **source-verified**. |
| Executed | PASS (handler) | Given a resolved policy, the handler posts one ledger entry and a settled marker. **source-verified**. |
| Effective | PARTIAL | `claimPayoutCents` uses notice, active, carried/required, deductible, sum insured and `alreadySettled`; but the loss figure comes from NCAI-06 and there is no annual aggregate (NCAI-09). **source-verified**. |
| Observable & recoverable | PARTIAL | Claim result discloses payout/notice/loss day and `ignoredArgs`; `get_non_crop_insurance` is the intended read path but is unoperable (NCAI-02). Late claim fails closed. **source-verified**. |
| Settled & durable | PASS | `cash` debited, `other_income` credited, `finance.cashCents` refreshed; marker survives ticks/year; NAV reads cash once. **source-verified**. |
| Repeatable & economical | PASS | Second claim on same loss → `ALREADY_FILED` (settled marker), also `claimNoticeMet(..., alreadySettled)` refuses. **source-verified**. |

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Notice clock derived from recorded loss | `tools/registry/insurance.ts#nonCropObservedLoss:129-168` — incident → `openedYearIndex/openedDay`; event → `clockAtTick(event.startTick)`; absolute-day diff vs `claimNoticeMet` with `CLAIM_NOTICE_DAYS=30` | source-verified |
| **INS-01 resolved**: caller `lossDay` echoed only | `registry/insurance.ts:1123-1127` reads caller day for echo, `:1148` uses `nonCropObservedLoss`, `:1221` echoes `callerLossDay`, `:1246` lists `'lossDay'` in `ignoredArgs` | source-verified (re-derived, not re-reported open) |
| Claim reads state-derived policy, hint clamped | `registry/insurance.ts:1450-1518` → `findNonCropPolicy`, `resolveNonCropLoss`; caller `reportedDay` forced to `currentDay` (`:1509`) and echoed (`:1471`) | source-verified |
| Notice maths | `engine/non-crop-insurance.ts#claimNoticeMet:101-115`, `#CLAIM_NOTICE_DAYS:98`; `alreadySettled` short-circuit at `:107` | source-verified |
| Coinsurance maths | `engine/non-crop-insurance.ts#coinsurancePayoutCents:32-54`, `#coinsurancePenaltyFactor:65-78`, `#deductiblePayoutCents:81-95`, `#COINSURANCE_REQUIRED_PCT:58`; required value from `#nonCropRequiredCents:607-623` (`perilBacked: source !== 'asset'` at `registry/insurance.ts:1178-1180`, `:1581-1583`) | source-verified |
| Single payout function with guards | `#claimPayoutCents:118-149` — `alreadySettled` → 0; `!noticeMet || !policyActive` → 0; capped at min(carried, sum insured) then deductible | source-verified |
| Lapse denial is fail-closed | `registry/insurance.ts:1567-1576` computes `active` from `policyActive` + `nonCropLapsedYear`; `:1587-1606` returns `CLAIM_DENIED` with `policyActive:false` and reason | source-verified |
| Double-claim guard | `registry/insurance.ts:1547-1564` checks `nonCropSettledClaimKey` in `programsState.funds` → `ALREADY_FILED`; `#nonCropSettledClaimKey:374-380`, `#isNonCropClaimSettled:388-397` | source-verified |
| Indemnity ledger posting | `registry/insurance.ts:1608-1624` debit `cash` / credit `other_income`; `:1634-1636` `finance.cashCents = accountBalanceCents(ledger,'cash')` | source-verified |
| Persisted markers/notice | `registry/insurance.ts:1625-1656` — `noncrop_claims_<policy>` + `noncrop_claim_settled:<policy>:<ref>:<year>` in `funds`, `NOTICE-NONCROP-CLAIM_PAID` via `uniqueNoticeId` | source-verified |
| NAV settlement once | `engine/scoring.ts#collectRawSums:766-840` includes `cash: state.finance.cashCents` (`:839`); `#assembleNav:960-1003` totals assets minus debt/obligations with no separate `other_income` bucket → no double count | source-verified |
| **Schema hole (claim)** | static `exportToolSchemas()` for `claim_non_crop_loss` → properties include `incident_id`, `event`, `eventId`, `lossCents`, `loss_day`, `reportedDay`; **no `policy_id`/`policyId`** | source-verified (static schema export) |
| **Schema hole (read-back)** | static `exportToolSchemas()` for `get_non_crop_insurance` → properties include `incident_id`, `eventId`, `loss_day`; **no `policy_id`** and no `lossCents` hint | source-verified (static schema export) |
| Root cause | `tools/registry.ts#readToolArgKeys:346-389` and `#mutationToolArgKeys:392-412` narrow to description words; `get_non_crop_insurance` description (`registry/insurance.ts:1113-1114`) never says "policy"; `claim_non_crop_loss` description (`:1446-1447`) says only plural "policies", which singularizes to `policie` and never matches the `policy_id` key | source-verified |
| No annual aggregate | `claimPayoutCents` caps one payout at sum insured; `nonCropSettledClaimKey` is per policy/reference/year; no per-policy-year accumulated paid marker exists | source-verified (NCAI-09) |

## Complete trace

| Element | Current reality |
| --- | --- |
| **Public tool / action** | `claim_non_crop_loss`, domain `insurance`, action `claim_non_crop`, order 32.3, phase `M/A/E` (`registry/insurance.ts:1440-1447`). Read path: `get_non_crop_insurance`, order 32, phase `*` (`:1107-1114`). |
| **Exact schema** | Exported properties for `claim_non_crop_loss`: `incident_id`, `event`, `eventId`, `lossCents`, `loss_day`, `reportedDay`, plus generic keys — **no `policy_id`** (NCAI-03). For `get_non_crop_insurance`: `incident_id`, `eventId`, `loss_day`, paging keys — **no `policy_id`** (NCAI-02). Handler reads `policyId` via `stringArg` (`registry-types.ts:208-211`), which only sees `args['policyId']` (mirrored from `policy_id` by `#normalizeToolArgKeys:354`). Dispatch validation: read tool uses closed `aliasExpandedSchema(inputSchema)` (`registry.ts:882-883`) → a guessed `policy_id` is rejected; mutation tool uses domain-wide `validationSchemaFor('insurance', true)` (`registry.ts:884`) → a guessed `policy_id` would pass. |
| **Registration / availability predicate** | `insuranceToolEntries` → `TOOL_REGISTRY:844`; admitted by `#isAgentAdmitted:962`; phase filter in `#availableToolsForState:1054`; no `available`/`prerequisite` predicate on either tool. |
| **Handler** | `registry/insurance.ts:1448-1678` (claim) and `:1115-1260` (read). Both are state-derived; read tool is non-mutating. |
| **Engine mutation** | One ledger post, two `funds` markers, one notice; no engine-system mutation beyond `FarmState` fields at the tool boundary. |
| **Scheduler / Night caller** | None for the non-crop claim itself — the indemnity posts immediately at tool call (`registry/insurance.ts:1608`). `insuranceSettlementNight` (`finance/insurance-night.ts:178`, `#indemnityCentsFromPolicy` call at `:317`) settles **crop** policies only; it is the resolved live Night caller named in the prompt's remediation notes, not a non-crop path. |
| **Persisted state / invariants** | `programsState.funds` settled/claim markers; no invariant validates the non-crop seam (`invariants-insurance.ts:7` covers `state.insurance.policies` only — NCAI-11). |
| **Observation / alert** | `NON_CROP_CLAIM_PAID` notice; result data (`payoutCents`, `noticeMet`, `lossDay`, `lossYearIndex`, `coinsurancePct`, `ignoredArgs`); `get_insurance_status` claim counts. |
| **Ledger / NAV settlement** | debit `cash` / credit `other_income`, `cashCents` from ledger; `computeNav` adds cash once. Durable across tick/year because markers and ledger are persisted. |
| **Exact source symbol** | `src/farmbench/tools/registry/insurance.ts#nonCropObservedLoss`, `#insuranceToolEntries` (32/32.3); `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents`, `#claimNoticeMet`, `#coinsurancePayoutCents`; `src/farmbench/engine/scoring.ts#computeNav`. |
| **Evidence class** | source-verified; static schema export only. No fixed-seed dispatcher probe (not authorized), no model call. |

## Resolved-since-prior-audit re-derivation

- **INS-01 (resolved, confirmed)**: `get_non_crop_insurance` gets its notice clock from `nonCropObservedLoss` (`registry/insurance.ts:1148`) and lists caller `lossDay` in `ignoredArgs` (`:1246`). **Not** re-reported as open. The remaining NCAI-02 is a *different* defect (missing `policy_id` in the exported schema).
- **Live Night caller**: `indemnityCentsFromPolicy` is called at `finance/insurance-night.ts:317` inside `insuranceSettlementNight`, wired at `finance-system.ts:164`. Confirmed present. (Crop path.)
- **Policy maths live**: `coinsurancePayoutCents`, `claimNoticeMet`, `nonCropLapsedYear`, `claimPayoutCents` all have live callers named above. Confirmed.

## Findings raised here

- **NCAI-02 (Critical)** — read tool schema omits `policy_id` → `get_non_crop_insurance` unoperable from the provider.
- **NCAI-03 (Critical)** — claim tool schema omits `policy_id` → schema-driven claim resolves `UNKNOWN_POLICY`.
- **NCAI-06 (High)** — loss basis unbound to asset and containment-blind (shared with stage 3).
- **NCAI-09 (Medium)** — no annual aggregate across distinct losses.

See [findings-and-fixes.md](findings-and-fixes.md).
