# Verification and method — weed-program farmer

## What was done

Source-first audit of FarmBench for the weed-program persona, following
`prompts/scenario-prompts/41-weed-program-farmer.md` as the full instruction set.

- Read the design docs first, and only those: every non-test Markdown file
  directly under `lat.md/` (not `lat.md/tests/**` or `lat.md/.cache/**`) used by
  this lens — `crops.md`, `compliance-trade.md`, `precision-agronomy.md`,
  `land-water.md`, `crop-operations.md`, `tool-catalog.md`, `tool-plumbing.md`,
  `tools.md`, `lat.md/lat.md`, `provenance-integrity.md` — plus root `README.md`
  and `CHANGELOG.md`. `plans/` and `deferred/` were not read.
- Re-derived behavior from current source starting at `TOOL_REGISTRY`,
  `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`,
  `fallbackArgKeysFor`/`TOOL_ARG_KEYS_BY_NAME`, `validateToolArgs`,
  `normalizeToolArgKeys`, `invokeTool`/`invokeToolCore`, then handler → engine
  mutation → schedule/Night → observation → ledger/scoring → invariants for all
  seven stages and every symbol named in prompt section 4.
- Searched for callers of each named helper (`projectWeedSeedbank`,
  `advanceWeedSeedbank`, `decayHerbicideCarryover`, `fieldMoaResistance`,
  `weedCompletionCharges`, `weedChargeOrderTag`, `ledgerRecordsWeedOrder`,
  `withWeedOrderTags`, `tillagePolicySettlement`, `rotationAcceptance`,
  `plantingRotationQuality`, `refinedRotationQualityFactor`,
  `rotationWeedPressure`, `reiOverrideConsequence`, `labourHoursPerAcre`,
  `tillageFuelMultiplier`) instead of trusting doc claims.
- Recorded the persona knobs in [stage-7-profit.md](stage-7-profit.md#persona-run-record)
  and the [README](README.md#persona-and-run-record).

## Evidence classes used

| Label | Meaning in this report |
| --- | --- |
| **source-verified** | Read from current source in this workspace with a named file/symbol; every material claim in this report is in this class. |
| **committed-artifact** | A dated committed file (`CHANGELOG.md`, catalog JSON). Used only as historical context; not treated as proof of today's behavior. |
| **runtime-probed** | None. No test, dispatcher probe or model provider was used. |
| **historical** | The "Current implementation notes (post-remediation)" leads in the scenario prompt and the absence of an older report; used as leads and re-derived from source before being repeated. |

## What was not done

Per the prompt and operator constraints:

- No `bun test`, no test harness/CI/check chain, no live model provider or LLM API.
- No fixed-seed dispatcher probe (no operator authorization), so runtime behavior
  is explicitly **not re-probed**. No stage is rated Fully functional.
- No source, test, catalog, configuration or `lat.md/` file was modified. Only
  the ten Markdown files in `prompt_results/agent-readiness-v6/weed-program-farmer/`
  were written.
- No insect/disease threshold, fertility, irrigation, marketing or livestock
  audit was performed except where a weed decision touches those seams.

## Historical lead mapping

A prior `weed-program-farmer` report was tracked in git HEAD under the same
target folder but had been deleted from the working tree before this run (files
`01-orientation.md` … `07-profit.md`, `README.md`, `findings-and-fixes.md`,
`verification.md`). It was consulted **only after** the source-first findings
were formed, to preserve finding IDs. Its `F41-02`, `F41-03` and `F41-04` were
re-derived from current source; the prompt's own "Current implementation notes"
were likewise treated as historical leads and independently verified:

| Lead | Status in this report |
| --- | --- |
| `L-41-3` — seedbank projection wired to a status read | **Resolved, source-verified**: `observability.ts#weedRiskView` → `get_field_status`; advisory only. Remaining assumption defect tracked as [L-41-4](findings-and-fixes.md#l-41-4). |
| `M-41-1` — weed-pass charge dedupe via structured order tags | **Resolved, source-verified**: `agronomy.ts#weedChargeOrderTag`/`#ledgerRecordsWeedOrder`/`#withWeedOrderTags`; no memo substring. |
| "Still open (Low): advisory projection uses fixed assumptions that disagree with live completion math" | **Confirmed as [L-41-4](findings-and-fixes.md#l-41-4)** (prior `F41-02`), with the added observation that two advisory call sites use opposite fixed parameters. |
| Prior `F41-03` — resistance gate is booking-time only | **Confirmed still open as [F41-03](findings-and-fixes.md#f41-03)**: `grep` finds no resistance call in `activateOperationWorkOrder`. |
| Prior `F41-04` — `advanceWeedSeedbank` mixes per-day/per-call control units | **Confirmed still open as [F41-04](findings-and-fixes.md#f41-04)**: control remains a flat 0.18 per call. |

## Gate verification summary

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 Orientation | Pass | Pass | Pass (read/static) | Pass | Partial (M-41-2) | n/a | Pass |
| 2 Seedbank/carryover | Pass | Pass | Pass (static) | Pass | Partial (L-41-4) | Pass (static) | Pass (technical) |
| 3 Mode rotation | Pass | Pass | Pass (static) | Pass | Partial (M-41-2, F41-03) | Pass (static) | Pass (technical); M-41-3 |
| 4 Mechanical control | Pass | Partial (L-41-5) | Pass (static) | Pass | Partial (L-41-5) | Pass (static) | Partial (M-41-3) |
| 5 Tillage/rotation | Pass | Pass | Pass (static) | Pass | Pass | Pass (static) | Pass (technical) |
| 6 Label gates | Pass | Pass | Pass (static) | Pass | Pass | Pass (static) | Pass (technical) |
| 7 Profit | Pass | Pass | Pass (static) | Pass (static) | Pass | Pass (static) | **Not verifiable** |

"Pass (static)" means the source symbol, caller and persisted effect were
verified but the dispatcher path was not executed; it is not a runtime claim.

## Key source symbols checked

- Registry/dispatch: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`,
  `#TOOL_BY_NAME`, `#providerVisibleTools`, `#availableToolsForState`,
  `#exportToolSchemas`, `#findTool`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`,
  `#fallbackArgKeysFor`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`;
  `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`,
  `#normalizeToolArgKeys`; `src/farmbench/runner/dispatcher.ts#invokeTool`,
  `#invokeToolCore`, `#idempotencyKey`.
- Observation: `src/farmbench/tools/registry/observability.ts#weedRiskView`,
  `#getFieldStatus`, `#observabilityToolEntries`;
  `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`,
  `#scout_field`; `src/farmbench/tools/registry/info-economy.ts#scout_field_visit`,
  `#get_scouting_history`; `src/farmbench/engine/observe.ts#buildObservation`;
  `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts`.
- Weed physics/resistance: `src/farmbench/engine/agronomy.ts#createAgronomySystem`,
  `#fieldMoaResistance`, `#weedChargeOrderTag`, `#ledgerRecordsWeedOrder`,
  `#withWeedOrderTags`, `#weedCompletionCharges`;
  `src/farmbench/engine/soil.ts#advanceWeedSeedbank`,
  `#decayHerbicideCarryover`, `#projectWeedSeedbank`;
  `src/farmbench/tools/registry/field-work-resistance.ts#withRecordedSprayMode`,
  `#sprayResistanceDecision`, `#sprayThresholdBlock`;
  `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`,
  `#weedToolDecision`, `#WEED_TOOL_ECONOMICS`, `#mechanicalSeedbankAfter`,
  `#checkApplicationLabel`, `#reiOverrideConsequence`;
  `src/farmbench/engine/pests.ts#pestTreatmentChargeCents`.
- Work orders/settlement: `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`,
  `#createOperationWorkOrder`, `#resolveOperationSeams`;
  `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`;
  `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`,
  `#weedResistanceForOrder`, `#applySprayWorkOrderCore`;
  `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges`;
  `src/farmbench/engine/ledger.ts#postLedgerEntry`;
  `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`.
- Rotation/profit: `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement`,
  `#tillageSystemForbids`; `src/farmbench/engine/field-history.ts#rotationAcceptance`,
  `#plantingRotationQuality`; `src/farmbench/engine/crop-quality.ts#rotationWeedPressure`,
  `#refinedRotationQualityFactor`; `src/farmbench/engine/harvest.ts#harvestGrade`;
  `src/farmbench/engine/markets.ts#sellSpotLot`;
  `src/farmbench/engine/scoring.ts#scoreFarmRun`;
  `src/farmbench/engine/state/invariants.ts#assertStateInvariants`,
  `#assertFieldChemicalState`.

## Limitations

- Source-derived arithmetic can show that the advisory projections use
  inconsistent event assumptions, but it cannot show that a fixed-seed
  dispatcher path succeeds or that this persona is profitable.
- No `runtime-probed` evidence appears in any stage document. A future audit
  with operator authorization should run one clean fixed-seed 365-day weed
  program and two controls (rotated chemistry, treadmill chemistry) before
  upgrading the verdict.
