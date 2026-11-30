# Verification — welfare-premium farmer (current-source re-run, 2026-11-29)

Current source commit `b170effb` (HEAD); prior deliverables at `b22a8a34`. All 10 files in this folder were replaced. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/livestock-systems.md`, `lat.md/community-welfare.md`, `lat.md/livestock.md`, `lat.md/enterprise-economics.md`, `lat.md/compliance-trade.md`, `lat.md/finance.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/v6-remediation.md`, `README.md`, `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json`.

## Source modules read or symbol-inspected (source-verified)

`engine/livestock-welfare.ts#welfareBand/#welfarePremiumMultiplier/#WELFARE_MINIMUM_STANDARD/#herdWelfare/#farmWelfare/#farmMeetsWelfareStandard/#transportWelfare`; `engine/care.ts#CARE_TASK_SPECS/#daysSinceFed/#careStatus/#careDutyCoverage/#herdIsNeglected/#creditCareReserves`; `engine/livestock-husbandry.ts#herdDiscipline/#dystociaAtCalving/#shearingYield/#shearReliefActive`; `engine/livestock-ration.ts#dystociaRisk`; `engine/routine-husbandry.ts#applyRoutineProcedure`; `engine/housing.ts#HOUSING_GUIDE_MATRIX/#HOUSING_KINDS/#HOUSING_FULL/#checkHousingCapacity`; `engine/housing-grazing.ts:2-7/#AU_PER_HEAD_BY_SPECIES/#stockingDensityAuHa/#overstockingConditionPenalty/#overstockingMortalityUplift/#grazingDaysAvailable`; `tools/registry/housing.ts#housingToolEntries`; `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `engine/livestock-sale-gate.ts#livestockSaleGate:290`; `engine/livestock-processing.ts#processorDeliveryAcceptance/#processorTransportSettlement/#processorPickupFromSale:276/#auctionSale`; `engine/livestock-health.ts#processorPickupOutcome:292/#PROCESSOR_WELFARE_MINIMUM:289`; `engine/livestock.ts:622-637`; `tools/registry/markets.ts#marketsToolEntries`; `tools/registry/animal-care.ts#animalCareToolEntries`; `tools/livestock/registry-livestock.ts#manageLivestock`; `engine/observe.ts#buildObservation`; `engine/observe-alerts.ts#herdDecisionProjection/#noticeEnablingTool/#namedDeadlines`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#computeNav`; `engine/state/invariants.ts#assertStateInvariants`; `validity/persona-lanes.ts#REAL_TOOL_PERSONA_LENSES`; `runner/lifecycle-drivers-environmental.ts:1746`; `runner/scenario-library.ts#runV6PersonaCounterfactuals`.

## Method

`TOOL_REGISTRY` → provider/schema export → `availableToolsForState` → validation/normalization → `invokeTool` → handler → engine mutation → Night pass → observation → ledger/NAV → invariants. Direct reads only; each prior finding's exact symbol re-opened at `b170effb`.

## Evidence classes used

**source-verified**, **committed-artifact**, **historical** only. No **runtime-probed** evidence (no dispatcher probe, `bun test`, check chain, script, CLI or live provider).

## Re-status of prior findings

- WP-02 — **RESOLVED** (lane `v6-welfare-premium-farmer` now exists at `persona-lanes.ts:49`; it is a `proxy:true` 90-day synthetic-lot lane, not a welfare-priced lane).
- WP-03/04/05 — **STILL OPEN** (re-read at `b170effb`).
- WP-01, all-outlet sale gate, settlement pricing — **RESOLVED/CLOSED** (re-verified).

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, realized premium and persona profitability not runtime-probed.
- No `bun test`, check chain, script, CLI or live provider run.
- The proxy persona lane prices a synthetic lot, not a welfare premium; it cannot establish premium profitability.

## Caveat

Source snapshot only at `b170effb`; parallel edits possible. Source-only audit can establish defects, not dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`; changed files `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/registry/animal-care.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
