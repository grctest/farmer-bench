# Verification record — mechanical weeder audit

## Scope compliance

| Contract item | Status |
|---|---|
| Read `plan-prompt/equipment-25-mechanical-weeder.md` in full | done (95 lines) |
| Read all non-test `lat.md/*.md` (excluded `lat.md/tests/**`, no `.cache/**` present) plus root `README.md` and `CHANGELOG.md` | done; current map was `agent-readiness`, `remediation-state`, `code-quality-improvements`, `tool-catalog`, `tool-plumbing`, `tools`, `navigation` plus domain docs |
| Did not use `plans/` or `deferred/` for current status | respected |
| Source-first: findings formed from current `src/` before any prior audit | respected; no `agent-readiness*/`, sales or environmental audit content was consulted for status |
| Used `lat locate`/direct reads | `lat_search` returned no results and `lat_locate` found no sections, so all grounding used direct file reads |
| No `bun test`, full check chain, live providers or dispatcher probes | respected; runtime marked **not re-probed** |
| No changes to source, tests, catalogs, config or `lat.md/` | respected |
| No sibling audit folders touched | respected; writes only to `entity-readiness/equipment/mechanical-weeder/` |

## Evidence labels used

- **source-verified (SV)** — every material claim in the stage docs and findings is derived from a cited `src/farmbench/...:line` or `#symbol`. This includes source-derived arithmetic (e.g. `machineWorkRateFactor(58) = 0.86`) and source-proven absence of callers.
- **committed-artifact (CA)** — published reference profit figures quoted from `README.md`/`CHANGELOG.md`/`lat.md/validity-evidence.md`; dated evidence, not proof of today's runtime.
- **runtime-probed (RP)** — none.
- **historical (H)** — none used for status.

No document claims a dispatcher path succeeded. A source-only audit can establish a defect (MW-25-01, MW-25-02, MW-25-03, MW-25-05, MW-25-06, MW-25-10, MW-25-12, MW-25-15, MW-25-16, MW-25-17), a schema/handler mismatch (MW-25-06), or a double posting (MW-25-04); it cannot establish profitability or a completed 365-day run.

## Verification checklist by gate

| Gate | Source evidence checked | Result |
|---|---|---|
| Exposed | `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `fallbackArgKeysFor`, name-uniqueness scan | Mostly pass; MW-25-06 |
| Reachable | phase/availability predicates, cash/duplicate/catalog guards, capacity derivation | Pass |
| Executed | `invokeTool` → `validateToolArgs` → `normalizeToolArgKeys` → handler → engine → scheduler/Night | Mostly pass; MW-25-01/02/03 |
| Effective | seedbank, resistance, condition, fuel, repair, resale reads | Mostly pass; MW-25-04/08/13/14 |
| Observable and recoverable | `buildObservation`, `observe-alerts`, `get_machinery_status`, `get_field_status` | Partial; MW-25-05/09/12 |
| Settled and durable | `postLedgerEntry`/`applyEffects`, `assertStateInvariants`, `runTick`, `scoreFarmRun`, snapshots | Partial; MW-25-01/04/11 |
| Repeatable and economical | second-season seams, counterfactual lens coverage | Not verifiable; MW-25-16 |

## Source symbols confirmed present

`catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`; `tools/registry/machinery.ts#machineryToolEntries`, `#buy_machine`, `#sell_machine`; `engine/equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`; `engine/machinery.ts#checkMachineConfigure`, `#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard`, `#machineWorkRateFactor`, `#machineGrounded`, `#machineFuelBurnL`, `#machineHoursUntilService`, `#repairQuoteCents`, `#repairDowntimeDays`, `#resaleValueAtCondition`, `#auctionRealisedGrossCents`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`; `engine/machinery-system.ts#createMachinerySystem`, `#runScheduledMaintenance`, `#applyMachineLayUp`, `#applyCalibrationConsequences`; `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`; `engine/crop-operations.ts#applyFieldOperationCompletion`; `engine/crop-completion.ts#applyCropWorkOrderCompletion`; `tools/registry/machinery-configure.ts#configureMachineToolEntry`; `tools/registry.ts#exportToolSchemas`; `engine/observe.ts#buildObservation`; `engine/tick.ts#runTick`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants`.

## Lat post-task checklist

- **Update `lat.md/`**: not applicable and explicitly forbidden by the audit's hard constraints (no modification to source, tests, catalogs, configuration or `lat.md/`).
- **Run `lat check`**: attempted; the `lat` CLI is not on `PATH` in this environment (`lat: command not found`) and the built-in Lat check returned `Check failed`. No semantic-search index or API key was available, so grounding used direct reads as the prompt permits. Because the graph could not be validated and must not be edited here, this post-task item remains unsatisfied by tooling, not skipped by choice.
- No source, test, catalog, configuration or `lat.md/` file was created or modified by this audit.

## Bottom line

Technical support for the mechanical weeder is **partially functional**: the implement's identity, acquisition, wear, repair, disposal and weed physics are wired end to end, but a free NAV mint, a missing attachment gate, a permanent lay-up flag, a double fuel posting and a dead cold-start alert prevent a "fully functional" verdict. Economic viability is **not verifiable** from source alone; no weeder-specific fixed-seed cycle or counterfactual lens exists, and published reference profitability belongs to a different driver.
