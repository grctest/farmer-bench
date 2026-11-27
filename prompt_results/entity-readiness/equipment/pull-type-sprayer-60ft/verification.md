# Verification — Pull-type sprayer (60 ft) audit

## Posture

- Read-only, source-first. All non-test `lat.md/*.md` files (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md` were read for intent; the implementation map used was `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md`. No `plans/` or `deferred/` status was used.
- Persona inputs recorded: seed **3**, ruleset **`standard`**, opening **`CANONICAL_OPENING_ID`**, horizon **365 days / 1460 ticks**. No seed-1 or generic reference profitability is inferred for this entity.
- **Runtime: not re-probed.** No dispatcher invocation, `bun test`, full check chain or live provider was run. No runtime success is claimed.
- Writes were confined to `prompt_results/entity-readiness/equipment/pull-type-sprayer-60ft/`.

## Claim classification

| Class | Used for |
|---|---|
| **source-verified** | All findings, catalog literals, helper call graphs, registrations, gates, ledger/NAV/invariant wiring in this folder. |
| **committed-artifact** | Published reference seeds/profitability/horizon statements in `README.md`, `CHANGELOG.md` and `lat.md/`. Dated evidence only. |
| **historical** | Prior audit IDs or probe hints, never used to establish current status. |
| **runtime-probed** | **None.** |

## Gate coverage

| Gate | Coverage |
|---|---|
| Exposed | PASS — `TOOL_REGISTRY` uniqueness `src/farmbench/tools/registry.ts:578-644`; `providerVisibleTools`/`exportToolSchemas` `:736-861` |
| Reachable | PASS/PARTIAL — `availableToolsForState` `src/farmbench/tools/registry.ts:714-733`; `machineCapabilityVerdict` `src/farmbench/engine/scheduler/machine-capability.ts:100-862`; trafficability `src/farmbench/engine/scheduler/index.ts:824-845` |
| Executed | PASS — `invokeTool` `src/farmbench/runner/dispatcher.ts:832-854`; validation `src/farmbench/runner/tool-validation.ts:39-71`; aliases `src/farmbench/tools/registry-types.ts:325` |
| Effective | PASS/PARTIAL — engine writes at `src/farmbench/engine/machinery-system.ts:217-...`, `src/farmbench/engine/crop-operations.ts:1203-...`, `src/farmbench/engine/crop-completion.ts:700-...` |
| Observable + recoverable | PARTIAL — `buildObservation` `src/farmbench/engine/observe.ts:2280`; `NOTICE_TOOL_BY_CODE` `src/farmbench/engine/observe-alerts.ts:2208-2234` |
| Settled + durable | PASS — `postLedgerEntry` `src/farmbench/engine/ledger.ts:141`; `scoreFarmRun` `src/farmbench/engine/scoring.ts:549-550,968`; `runTick` `src/farmbench/engine/tick.ts:80` |
| Repeatable + economical | NOT VERIFIABLE / PARTIAL — year-scoped stamps in `src/farmbench/engine/machinery-system.ts:1541-1721`; no authorized fixed-seed entity run |

## Symbol checks named in the prompt

Every cited symbol was searched in current `src/`: `parseEquipmentCatalog`/`EQUIPMENT_OPERATIONS` (`src/farmbench/catalog/equipment.ts`), `buyMachine`/`leaseMachineCostCents` (`src/farmbench/engine/equipment-acquisition.ts`), `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts`), `applyMachineWear`/`weatherWearMultiplier`/`machineWorkRateFactor`/`machineGrounded`/`GROUNDED_CONDITION`/`checkMachineConfigure`/`machineHoursUntilService`/`breakdownHazard`/`repairDowntimeDays`/`repairQuoteCents`/`resaleValueAtCondition`/`auctionRealisedGrossCents`/`machineFuelBurnL`/`dieselQuoteCentsPerL`/`coldStartFailureRisk`/`machineColdExposureLossPct` (`src/farmbench/engine/machinery.ts`), `createMachinerySystem`/`runScheduledMaintenance`/`applyMachineLayUp`/`applyCalibrationConsequences` (`src/farmbench/engine/machinery-system.ts`, where the latter three are module-local functions with live call sites), `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` and the named consequence helpers (`src/farmbench/engine/calibration.ts`), `repairToolEntries`/`configureToolEntries`, `applyFieldOperationCompletion`/`applyCropWorkOrderCompletion`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`. Stale or absent symbols are recorded as findings; a definition with no caller is not counted as an implemented loop.

## Verdicts

- **Overall: Partially functional**.
- **Technical support: Partially functional.**
- **Economic: Not verifiable.**

## Not claimed

- No runtime success, dispatcher result, test result, full-check result, NAV delta, profit figure or acreage/yield figure is attributed to this machine.
- No claim that a committed artifact proves today's source behaves identically.
