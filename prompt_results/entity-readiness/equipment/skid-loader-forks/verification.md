# Verification — skid loader pallet forks (`skid_loader_forks`)

## Persona and evidence record

| Field | Value |
|---|---|
| Persona | AI agent running a full season with one attachment entity: `skid_loader_forks` (Skid loader pallet forks, 1.2 m, T1 `construct`, 0-day lead) |
| Fixed seed | **None executed.** Static source read only; no `runConfig.weatherSeed` or dispatcher seed was used. Published reference artifacts use seed 3 but are not entity evidence (committed-artifact). |
| Ruleset | Standard ruleset assumed for reading conditional hooks (Night lay-up, service, cold exposure); source indicates those hooks run in standard runs. |
| Opening scenario | Cash-solvent opening farm with the shipped starting fleet; forks is **not** in `starting_fleet` and must be acquired via `buy_machine`/`lease_machine`. |
| Horizon | Crop-year 1, day 1–365, four phases/day (M/A/E/N + R), per `lat.md/tools.md` and `lat.md/scoring.md`. |
| Evidence classes | **source-verified** (primary), **committed-artifact** (catalog JSON, reference-year artifact), **historical** (prior audit IDs/prompt notes), **runtime-probed: none**. |

No runtime probe was performed. Per operator instruction, no `bun test`, full check chain, CI check or live model provider was invoked, and no fixed-seed public-dispatcher probe was authorized. Operators explicitly requested that a fixed-seed dispatcher probe be skipped and runtime behavior treated as not re-probed. All "Executed"/"Effective" conclusions below are static traces, not claims that a seeded path succeeds.

## Corpus inspected

Design docs read in full (non-test Markdown directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`) according to the prompt: focus docs `machinery-labor.md`, `catalog-domains.md`, `catalog-loaders.md`, `catalog.md`, `environmental-systems.md`, `land-water.md`, `finance.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`; plus `README.md` and `CHANGELOG.md` at the repo root. The prior report in the target folder was read as a **historical lead only** and did not establish any current status.

## Source files inspected (current)

- `src/farmbench/catalog/data/equipment.json` — `skid_loader_forks` row (lines 499–526), `skid_loader` row (412–439), `starting_fleet` (1001–1062).
- `src/farmbench/catalog/equipment.ts` — `#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#parseEquipmentCatalog`, `#validateMachine`, `#assertOperationCoverage`.
- `src/farmbench/engine/equipment-acquisition.ts` — `#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`, `#machineTierAllowedFor`.
- `src/farmbench/engine/machinery.ts` — `#weatherWearMultiplier`, `#applyMachineWear`, `#breakdownHazard`, `#machineWorkRateFactor`, `#checkMachineConfigure`, `#ATTACH_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH`, `#repairQuoteCents`, `#machineRepairQuote`, `#pausedWorkOrderIdsForMachine`, `#resaleValueAtCondition`, `#withRecomputedResale`, `#realisticResaleValueCents`, `#USED_MACHINE_CONDITION`, `#USED_MACHINE_SALE_HAIRCUT_PCT`, `#GROUNDED_CONDITION`, `#machineGrounded`, `#machineServiceOverdue`, `#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM`, `#defaultFuelCapacityL`, `#machineFuelBurnL`, `#COLD_START_UPSET_PCT`, `#coldStartFailureRisk`, `#COLD_WEAR_MULTIPLIER`, `#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#auctionSettlement`, `#machineAgeYears`, `#accumulateMachineOdometerKm`.
- `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`.
- `src/farmbench/engine/machinery-system.ts` — `#createMachinerySystem`, `#fuelRateLPerHour`, `#FALLBACK_BURN_L_PER_H`, `#fuelCapacityFor`, `#workOrderFuelBurnL`, `#applyMachineOdometer`, `#applyMachineLayUp`, `#applyMachineColdExposure`, `#completeReadyRepairs`, `#MACHINE_LAY_UP_COST_CENTS`.
- `src/farmbench/engine/infrastructure-assets.ts` — `#CONSTRUCT_CONDITION_GAIN_PCT`, `#applyStructureConstruction`, `#applyInfrastructureConstruction`.
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/scheduler/index.ts` (`postWorkOrderCosts` line 2127, completion call line 2616); `src/farmbench/engine/scheduler/zone-commit.ts#ZONE_COMMITTABLE_OPS`.
- `src/farmbench/engine/application-constraints.ts` — `#CONSTRUCT_SUB_TASKS`, `#ATTACHMENT_CONSTRUCT_SUITABILITY`, `#constructAttachmentGate`, `#loaderOverloadWearUpliftPct`, `#loaderTipHazardPct`, `#WRONG_ATTACHMENT_CODE`.
- `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` — selector and sub-task gates, `COLD_START_REFUSED`, `FUEL_EMPTY`.
- `src/farmbench/tools/registry/machinery.ts` — `machineryToolEntries`, `get_machinery_status`, `buy_machine`, `lease_machine`, `sell_machine`, `loaderFuelStamp`, `catalogFuelStamp`, `configureToolEntries` alias.
- `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`, `#resolveFleetBinding`.
- `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`, `#calibrateToolEntry`, `#refuelToolEntry`.
- `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`; `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`.
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`; `src/farmbench/tools/registry/scheduler.ts#start_work_order/#activate_work_order`.
- `src/farmbench/tools/registry.ts` — `#TOOL_REGISTRY`, `#TOOL_BY_NAME`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`.
- `src/farmbench/tools/input-schema-fallbacks.ts` — `#DEALER_HANDLER_ARG_KEYS`, `#fallbackArgKeysFor`, `#COMMON_TOOL_ARG_KEYS`.
- `src/farmbench/tools/tool-codes.ts` — `#TOOL_RESULT_CODES`, `#DOMAIN_REJECTION_CODES`, `COLD_START_REFUSED`.
- `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`assertStateInvariants` at line 1620).
- `src/farmbench/engine/observe.ts#buildObservation` and observation machine/infrastructure views; `src/farmbench/engine/scoring.ts` (`computeNav`, raw NAV sums line 780–783, `FORCED_LIQUIDATION_HAIRCUTS`).
- `src/farmbench/engine/lender.ts#lienSaleGuard/#lienSaleDecision`.

## Stage-by-stage evidence matrix

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical | Verdict |
|---|---|---|---|---|---|---|---|---|
| 1 Identity/catalog | PASS | PASS | PASS | PASS | PASS | PASS | NOT VERIFIED | Fully functional |
| 2 Acquisition/distinctness | PASS | PASS | PASS | PASS | PASS | PASS | NOT VERIFIED | Fully functional |
| 3 Configuration/mount | PASS | PASS | PASS | PARTIAL (sub-task gate dead) | PASS | PASS | NOT VERIFIED | Partially functional |
| 4 Construct work | PASS | PASS | PASS | PARTIAL (flat gain) | PASS | PASS | NOT VERIFIED | Partially functional |
| 5 Field/wear | PASS | PASS | PASS | PASS | PASS | PASS | NOT VERIFIED | Fully functional |
| 6 Service/repair/lay-up | PASS | PASS | PASS | PASS | PASS | PASS | NOT VERIFIED | Fully functional |
| 7 Observation/alerts | PASS | PASS | PASS | PASS | PASS | PASS | NOT VERIFIED | Fully functional |
| 8 Resale/NAV | PASS | PASS | PASS | PARTIAL (used NAV basis, lien hint) | PASS | PASS | NOT VERIFIED | Partially functional |
| 9 Failure/recovery | PASS | PASS | PASS | PASS | PASS (one wrong hint) | PASS | NOT VERIFIED | Fully functional |
| 10 Profit/invariants | PASS | PASS | PASS (static) | PARTIAL | PASS | PASS (static) | NOT VERIFIED / NOT ESTABLISHED | Not verifiable |

## Probes

None. No fixed-seed dispatcher probe, no test command and no live model call. Dynamic claims (dispatcher validation, normalization, idempotency at runtime, scheduler/Night execution on a seeded run) are therefore **not re-probed** and are labelled source-verified wiring only.

## Limits

- Source inspection proves registration, wiring, constants and arithmetic; it cannot prove that a seeded dispatcher path succeeds or that a 365-day run reaches terminal state without harness faults.
- The used-NAV figure (35,888¢) is arithmetic over published constants and the catalog row, not a runtime quote.
- Reference-year artifacts and prior audits are dated evidence; they are not proof of today's behavior and are not used to establish current status.
- Economic viability is explicitly **not established**; no generic reference profitability or single seed is claimed as entity profitability.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine mutations, constants, gates, arithmetic |
| committed-artifact | `equipment.json` `skid_loader_forks` row; `docs/reference/scripted-year-baseline.json` (non-entity) |
| runtime-probed | nothing in this pack |
| historical | prior audit finding IDs and prompt post-remediation notes (leads only) |

Back to the [pack index](README.md).
