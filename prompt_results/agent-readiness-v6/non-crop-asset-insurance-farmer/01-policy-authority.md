# Stage 1 — Policy authority

Gate: coverage, premium and deductible come from catalog/state, never a caller rate.
Verdict: **FAIL** (rate is derived; deductible, carried, sum-insured, renewal day and
inception are caller/no-op — INS-03, INS-04).

| Element | Evidence (source-verified) |
|---|---|
| Public tool + schema | `enroll_non_crop_policy`, `tools/registry/insurance.ts:1029` (`insuranceToolEntries`, spread into `TOOL_REGISTRY` at `tools/registry.ts:172`); args read in handler: `policyId, sumInsuredCents, renewalDay, deductibleCents, carriedCents` (no hand-written inputSchema on the entry) |
| Registration / availability | `providerVisibleTools()` = non-placeholder registry (`tools/registry.ts:771`); `availableToolsForState` phase/root gates only (`registry.ts:745`); no cash/asset predicate beyond handler check |
| Handler | `insurance.ts:1035-1101`: rejects unless `hasInsuredAsset` (real machine/structure id); `derivedRate = nonCropRateForAsset` (caller `rate` echoed in `ignoredArgs`); `carriedCents = min(caller, sumInsured)`, `requiredCents = round(sumInsured*0.8)`, `renewalDay`/`deductibleCents` caller values |
| Engine mutation | `encodeNonCropPolicy` (`non-crop-insurance.ts:415`) → string in `programsState.applications`; record fields: policyId, sumInsured, rate, renewalDay, deductible, carried, required (`non-crop-insurance.ts:404`) — **no inception day/year** |
| Scheduler / Night caller | Premium: `settleDueNonCropPremiums` (`non-crop-insurance.ts:734`) via `settlementSweepsNight` (`finance/lending-night.ts:127`) — posts only when `clock.day === renewalDay` |
| Persisted state / invariants | Policy string + `noncrop_premium_paid:<id>:<year>` marker; re-enrol silently replaces the existing record for the same policyId (`insurance.ts:1078`) |
| Observation | `get_insurance_status` decodes policies + active flag (`REGISTRY/observe.ts:1213`); renewal deadline alert (`observe-alerts.ts:728`, enabling tool `enroll_non_crop_policy`) |
| Ledger / NAV | Premium debit `insurance` / credit `cash` in Night pass; claim cash reaches NAV via `computeNav` cash bucket (`scoring.ts:705,632`) |
| Exact symbols | `nonCropRateForAsset`, `NON_CROP_BASE_RATE_PCT` (equipment 2%, structure 1.5%, other 5%), `encodeNonCropPolicy`, `settleDueNonCropPremiums` |

**Reality:** the *rate* authority holds (catalog by asset class, caller rate ignored).
Everything else fails the gate: deductible and carried are free caller assertions,
`renewalDay` is caller-chosen and premium is not due until that day, while
`policyActive(renewalDay, currentDay)` is true for every day before it
(`non-crop-insurance.ts:176`). There is no coverage-inception field, so a policy can
be bought after a loss and claimed the same year. See INS-03/INS-04.
