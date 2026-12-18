# Stage 1 — Policy authority (coverage, premium, deductible)

**Question.** Can the agent register a unique non-crop policy on a real building or
machine, with coverage, rate, premium and deductible derived from catalog/state
rather than caller assertion, and have exactly one premium post at Night?

**Answer.** The handler logic and the Night posting are live and source-verified, but
the **provider-visible schema for the purchase tool is incomplete**: it does not
expose the sum insured, deductible or carried amount that the handler reads. A
schema-conformant agent cannot purchase a policy. **Stage not functional** —
**Critical NCAI-01**, plus **Medium NCAI-07** (deductible is caller-elected).

## Gate classification

| Gate | Status | Basis |
| --- | --- | --- |
| Exposed | PARTIAL | `enroll_non_crop_policy` is registered, agent-admitted and exported, but its exported `inputSchema.properties` lacks `sum_insured_cents`/`deductible_cents`/`carried_cents` (NCAI-01). **source-verified** (static `exportToolSchemas()`). |
| Reachable | PASS | No `available` predicate or prerequisite; phase `M/A/E`; `hasInsuredAsset` is the only state gate and opening machinery/structures satisfy it. **source-verified**. |
| Executed | FAIL (path) | Handler would write an encoded policy and count, but the required `sumInsuredCents` defaults to 0 for a schema-conformant call → `VALIDATION_ERROR`. **source-verified**. |
| Effective | PARTIAL | Rate is state-derived (`nonCropRateForAsset`, caller `rate` ignored); deductible is caller-supplied with only an upper bound (NCAI-07). **source-verified**. |
| Observable & recoverable | PASS | `get_insurance_status` decodes policies with active status, claims and renewal premium. **source-verified**. `get_non_crop_insurance` read-back is separately broken (NCAI-02, stage 4). |
| Settled & durable | PASS | `settleDueNonCropPremiums` posts once per policy-year on the renewal day via Night. **source-verified**. |
| Repeatable & economical | PASS | Duplicate policy id refused with `ALREADY_FILED`; renewal premium uplift capped at 60%. **source-verified**. |

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Tool is registered and provider-visible | `src/farmbench/tools/registry.ts#TOOL_REGISTRY:844`, `#isAgentAdmitted:962`, `#providerVisibleTools:968`; `registry/insurance.ts#insuranceToolEntries:173`, order 32.1 | source-verified |
| Export order and phase | `tools/registry/insurance.ts:1264-1269` (`order: 32.1`, `phase: 'M/A/E'`), `#exportToolSchemas:1157` | source-verified |
| **Exported schema omits the money args** | static `exportToolSchemas()` for `enroll_non_crop_policy` → properties include `policy_id`, `renewalDay`, many generic keys; **no** `sum_insured_cents`, `deductible_cents`, `carried_cents` | source-verified (static schema export; no seed, no dispatch) |
| Root cause of omission | `tools/registry.ts#mutationToolArgKeys:392-412` narrows keys to words appearing in the tool description; `registry/insurance.ts:1270-1271` description never says "sum insured", "deductible" or "carried" | source-verified |
| Insurable-asset predicate | `engine/non-crop-insurance.ts#hasInsuredAsset:565-567`, `#nonCropAssetClass:537-550` (machines/equipment/structures, `'other'` invalid) | source-verified |
| Duplicate refusal | `tools/registry/insurance.ts:1287-1297` (`ALREADY_FILED` via `findNonCropPolicy`) | source-verified |
| Rate is engine-owned | `engine/non-crop-insurance.ts#NON_CROP_BASE_RATE_PCT:530-534` (equipment 2%, structure 1.5%, other 5%), `#nonCropRateForAsset:553-558`; `registry/insurance.ts:1346-1347` echoes caller `rate` in `ignoredArgs` | source-verified |
| Sum insured / deductible / carried validation | `registry/insurance.ts:1298-1353` (positive safe-integer sum insured; `0 <= deductible < sum`; `carried` clamped to sum insured) | source-verified |
| Stored requirement | `registry/insurance.ts:1361` `requiredCents = round(sumInsuredCents * COINSURANCE_REQUIRED_PCT)` | source-verified |
| Unique policy record | `engine/non-crop-insurance.ts#encodeNonCropPolicy:411-449`, `#NonCropPolicyRecord:400-408`; appended to `programsState.applications` at `registry/insurance.ts:1373-1391` | source-verified |
| Premium posting | `engine/non-crop-insurance.ts#settleDueNonCropPremiums:762-859`, called by `engine/finance/lending-night.ts#settlementSweepsNight:106,114` (Night) | source-verified |
| Premium amount | `engine/non-crop-insurance.ts#renewalPremiumCents:244-259`, `#nonCropPremiumCents:14-25`, `#CLAIM_PREMIUM_UPLIFT_PCT:238`, `#PREMIUM_UPLIFT_CAP_PCT:241`; ledger debit `insurance` / credit `cash` at `non-crop-insurance.ts:815-839` | source-verified |
| Once-only guard | `#nonCropPremiumPaidKey:356-360`, checked at `non-crop-insurance.ts:776-777`; `policyActive` gate at `779-785` | source-verified |
| Observation | `tools/registry/observe.ts#get_insurance_status:1190-1265` decodes `noncrop_policy:` entries, adds `active`, `claims`, `basePremiumCents`, `renewalPremiumCents` | source-verified |
| Deductible has no catalog/state authority | `registry/insurance.ts:1312-1329` — caller `deductibleCents` is the only source; no published deductible constant exists in `non-crop-insurance.ts` | source-verified (NCAI-07) |

## Complete trace

| Element | Current reality |
| --- | --- |
| **Public tool / action** | `enroll_non_crop_policy`, domain `insurance`, action `enroll_non_crop`, order 32.1, phase `M/A/E` (`registry/insurance.ts:1264-1269`). |
| **Exact schema** | Generated closed schema from `tools/registry.ts#fallbackInputSchema:435` → `mutationToolArgKeys:392`; exported by `#exportToolSchemas:1157`. Handler reads `policyId` (mirrored from `policy_id`), `sumInsuredCents`, `deductibleCents`, `renewalDay`, `carriedCents`, ignores `rate`. **Exported properties lack the first three money keys** — NCAI-01. Dispatch validation for this mutation tool uses the domain-wide `validationSchemaFor('insurance', true)` (`registry.ts:876-885`), which *would* accept `sumInsuredCents`, but the provider never sees it in the schema, so a schema-driven agent cannot send it. |
| **Registration / availability predicate** | `insuranceToolEntries` spread into `orderedTools` at `registry.ts:174`; `TOOL_REGISTRY` sorts by order (`:844`); `isAgentAdmitted` (`:962`) passes (no `placeholder`, no `agentSafe:false`); `availableToolsForState` (`:1054`) applies only phase, `available`, `prerequisite` and external-labour filters — none restrict this tool. No cash predicate at enrollment. |
| **Handler** | `registry/insurance.ts:1272-1395` → `hasInsuredAsset`, `findNonCropPolicy`, validation, `nonCropRateForAsset`, `encodeNonCropPolicy`, append to `programsState.applications`, `extendedSystems.nonCropInsurance.policies` count. |
| **Engine mutation** | New `noncrop_policy:<id>:<sum>:<rate>:<day>:<deductible>:<carried>:<required>` application string; no ledger entry at call time. |
| **Scheduler / Night caller** | `settleDueNonCropPremiums` (`non-crop-insurance.ts:762`) called from `engine/finance/lending-night.ts#settlementSweepsNight:114`; that sweep is wired into the Night chain (`finance-system.ts`/finance Night order). `insuranceBillingNight` (`finance/insurance-night.ts:63`, Night order slot at `finance-system.ts:162`) handles **crop** policies only and is not the non-crop billing path. |
| **Persisted state / invariants** | `programsState.applications[]` delimited string; `decodeNonCropPolicy` returns `null` on malformed entries (`:452-492`). `engine/state/invariants-insurance.ts#assertInsuranceState:7` validates only `state.insurance.policies` (crop), **not** the non-crop seam (NCAI-11). |
| **Observation / alert** | `get_insurance_status` (`observe.ts:1190`); premium notice `NOTICE-NONCROP-PREMIUM-<policy>-<year>` (`non-crop-insurance.ts:848-855`); lapse notice at `795-801` (stage 5). |
| **Ledger / NAV settlement** | Night: debit `insurance`, credit `cash` (`non-crop-insurance.ts:815-831`), `finance.cashCents` reset from `accountBalanceCents(ledger,'cash')` (`:837`). `computeNav` reads `state.finance.cashCents` directly (`scoring.ts#collectRawSums:839`, `#assembleNav:960-972`). One posting per policy-year. |
| **Exact source symbol** | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (tool 32.1); `src/farmbench/engine/non-crop-insurance.ts#settleDueNonCropPremiums`, `#nonCropPremiumCents`, `#renewalPremiumCents`; `src/farmbench/tools/registry.ts#mutationToolArgKeys`. |
| **Evidence class** | source-verified (file/symbol reads + static schema export). Runtime behavior not re-probed. |

## Findings raised here

- **NCAI-01 (Critical)** — purchase schema omits required money arguments → no schema-conformant enrollment succeeds.
- **NCAI-07 (Medium)** — deductible is caller-elected, violating "deductible comes from catalog and state, never a caller rate".
- **NCAI-11 (Low)** — no invariant covers the non-crop `applications`/`funds` seam.

See [findings-and-fixes.md](findings-and-fixes.md).
