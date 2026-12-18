# Verification and limits — crop insurance policy

## Checked (source reads only)

- Design docs: all focused `lat.md/` pages named in the prompt (`finance.md`, `finance-night.md`, `information-programs.md`, `events-markets.md`, `enterprise-economics.md`, `marketing-channels.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`) plus root `README.md` and `CHANGELOG.md`. `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not used to establish status.
- Engine: `insurance-engine.ts` (`InsurancePolicy`, `createInsurancePolicy`, `indemnityCents`, `indemnityCentsFromPolicy`, `preventedPlantingCents`, `preventedPlantingCentsForCrop`, `policyDeadlineDay`, `cropPolicyActiveFor`, `cropClaimReadiness`, `reportCropLossNotice`, `coverageVoidForFilings`, `settleDuePreventedPlanting`, `insuranceAppealDecision`, `findInsuranceClaimDenial`, `INSURANCE_ADJUSTER_SERVICE`, `INSURANCE_APPEAL_POLICY`); `finance/insurance-night.ts` (`insuranceBillingNight`, `insuranceSettlementNight`); `calibrated-finance.ts` (`RMA_CROP_PROFILES`, `RMA_DEADLINES`, `rmaPreventedPlantingFactor`, `rmaClaimTimeliness`); `finance-system.ts#createFinanceSystem`; `finance/lending-night.ts`; `lender.ts`; `reputation.ts`; `ledger.ts`/`scoring.ts`/`state/invariants.ts` via references; `state/invariants-insurance.ts`.
- Tools: `tools/registry/insurance.ts#insuranceToolEntries`, `tools/registry/observe.ts#get_insurance_status`, `tools/registry.ts#TOOL_REGISTRY#TOOL_BY_NAME#providerVisibleTools#exportToolSchemas#availableToolsForState#REQUIRED_TOOL_ARGS#CONDITIONAL_REQUIRED_TOOL_ARGS`, `tools/input-schema-fallbacks.ts`, `runner/tool-validation.ts#validateToolArgs#unsupportedToolArgs`, `engine/observe-alerts.ts#namedDeadlines`.
- Callers of every named helper were searched: `indemnityCents` → `indemnityCentsFromPolicy` → settlement + appeal; `preventedPlantingCents*` → claim tool; `cropPolicyActiveFor` → `covenantInputsFromState` only; `recordDefaultReputation` → credit only (not insurance).
- Only this report folder was written. No source, tests, catalog, config or `lat.md/` file was modified.

## Not run

- No `bun test`, check chain, CI gate or test harness of any kind (operator-forbidden).
- No live model provider / LLM API and no fixed-seed dispatcher probe (no operator authorization). **Runtime behavior was not re-probed**; a source-only audit cannot claim that a dispatcher path succeeds.
- Persona record for a future authorized probe: seed `1`, default `standard` ruleset, standard opening scenario, 365-day horizon (1,460 ticks). No committed artifact was used to establish current behavior.

## Evidence classes

| Class | Used for |
|---|---|
| source-verified | All stage traces, evidence matrices and findings CI-A…CI-H. |
| committed-artifact | None (no dated artifact treated as proof of today's behavior). |
| runtime-probed | None. |
| historical | Prior-report finding IDs CI-A/CI-B/CI-C (re-derived, not inherited) and prompt caveats CI-01 (resolved), CI-02 (resolved), CI-03 (economics unevidenced), CI-04 (adjuster standing-neutral). |

## Confidence

- High on structural claims (registration, schema, handlers, Night wiring, postings and invariants) — each is tied to a current symbol.
- High on CI-D/CI-E/CI-F/CI-G/CI-H (direct source contrasts).
- Moderate on CI-A/CI-B impact magnitude: the defect is source-verified, but the cents at stake depend on the acres planted and play style.
- No economic conclusion; no runtime success claim.
