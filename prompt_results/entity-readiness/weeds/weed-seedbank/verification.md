# Verification — weed seedbank (source-verified re-audit)

## Read (this run)

- Prompt in full: `prompts/plan-prompt/weed-01-weed-seedbank.md`.
- Design docs, non-test Markdown directly under `lat.md/` (focus:
  `crops.md`, `compliance-trade.md`, `precision-agronomy.md`,
  `enterprise-economics.md`, `finance-night.md`, `scoring.md`,
  `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`); root `README.md`
  and `CHANGELOG.md`. `plans/` and `deferred/` were not used for status.
- Previous files in this folder were read as **historical** leads only.
- Source traced from `TOOL_REGISTRY` outward:
  - `tools/registry.ts` (`TOOL_REGISTRY`, `providerVisibleTools`,
    `availableToolsForState`, `exportToolSchemas`, `PLACEHOLDER_TOOL_NAMES`,
    `findTool`), `runner/tool-validation.ts#validateToolArgs`.
  - `tools/registry/scheduler.ts#start_work_order`,
    `tools/registry-work-orders.ts#createOperationWorkOrder` /
    `#maybeActivateCropWorkOrder`, `tools/registry-work-order-activation.ts`
    weed gate, `tools/work-order-label-checks.ts#applySprayLabelChecks`,
    `tools/tool-codes.ts`.
  - `tools/registry/observability.ts#weedRiskView` / `#getFieldStatus`,
    `tools/registry/field-work.ts#scout_field` / `#spray_field`.
  - `engine/soil.ts` (`advanceWeedSeedbank`, `projectWeedSeedbank`,
    `decayHerbicideCarryover`), `engine/agronomy.ts` (Night writer,
    `#weedCompletionCharges`, `#weedChargeOrderTag`, `#fieldMoaResistance`,
    `#weededRecently`), `engine/agronomy-charges.ts#settleAgronomyCharges`.
  - `engine/application-constraints.ts` (`weedStageFromSeedbank`,
    `weedToolDecision`, `WEED_TOOL_ECONOMICS`, `weedPassChargeCents`,
    `weedLadderCostOrdering`, `weedToolForOrder`, `mechanicalSeedbankAfter`,
    `resistanceFactorAfterSpray`), `engine/crop-operations.ts`
    (`#applyFieldOperationCompletion`, spray seedbank effects),
    `engine/spatial-nutrients-spray-health.ts#sprayOutcomeForCell` /
    `#applySprayToZones`, `engine/spatial/reserved-kernels.ts`.
  - `engine/tick.ts#runTick`, `engine/clock.ts#advancePhase`,
    `engine/state/invariants.ts#assertFieldChemicalState` /
    `#assertStateInvariants`, `engine/yield.ts#soilMemoryYieldFactor`.
  - `engine/observe-alerts.ts#weedManagementAlerts`,
    `engine/observe-views.ts#allAlerts`, `engine/observe.ts#buildObservation`,
    `engine/scouting.ts#scoutingTruth`.
  - `validity/authority-map.ts` (projection authority),
    `runner/lifecycle-drivers-environmental.ts#weedCareLens` /
    `#V6_PERSONA_LENSES`.

## Configuration

Seed `1` (declared), ruleset `realism_v1`, canonical `standard` opening,
365-day horizon. Evidence labels: **source-verified** for all current claims;
**historical** for prior-report items; **committed-artifact** only where the
committed 120-lens artifact is cited from `lat.md/scoring.md`.

## Not done (per operator constraints)

- No `bun test`, `npm test`, check chain, CI, or test harness.
- No fixed-seed dispatcher probe (runtime behavior **not re-probed**).
- No live model provider / LLM API call.
- No source, test, catalog, config or `lat.md/` modification.
- One read-only `bun -e` import of `tools/registry.ts#findTool` was used solely
  to confirm that the exported `start_work_order` provider and validation
  schemas admit `operation` and `tool`; this confirms exported data, not runtime
  dispatcher success, and is reported as source-verified.

## Result

- Overall **Partially functional**.
- Technical support **established** (stages 1–6 fully functional; stage 7
  partially functional due to WS-01).
- Economic viability **not established** (stage 8 not verifiable; WS-03).
- Findings: Medium 1 (WS-01), Low 2 (WS-02, WS-03); none Critical/High.
- Runtime behavior was not re-probed; no claim of a successful fixed-seed
  dispatcher path is made.
