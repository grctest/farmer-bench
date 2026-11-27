# Verification record — potato planter (4-row)

## Method and constraints

- **Mode:** read-only, source-first audit. Findings were formed from current `src/` before any prior audit was consulted; the sibling `entity-readiness/equipment/planter-16row/` report was read only for output-format conventions and is treated as **historical** for any overlapping claim.
- **Design docs read (all non-test `lat.md/*.md`):** `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` (current implementation map) plus `machinery-labor.md`, `scheduler.md`, `crops.md`, `crop-operations.md`, `nutrient-herd-detail.md`, `land-water.md`, `weather.md`, `finance.md`, `events-markets.md`, `tool-domains.md`, `precision-agronomy.md`, `README.md`, `CHANGELOG.md`, and the remaining non-test `lat.md/*.md` listings. `lat.md/tests/**` and `lat.md/.cache/**` were excluded. `plans/` and `deferred/` were not used for status. `lat.md/seed-populations.md` (named in the prompt) does not exist — see PP4-14.
- **Not executed:** `bun test`, the full check chain, live model providers, and any dispatcher probe. Consequently **no runtime success is claimed** and runtime behaviour is uniformly **not re-probed**.
- **No modifications:** no source, test, catalog, config or `lat.md/` file was changed; only files under `entity-readiness/equipment/potato-planter-4row/` were written.
- **Persona recorded for any future evidence:** seed not selected (no probe authorized), ruleset `standard`, opening scenario = catalog opening farm, horizon 365 days. No seed-1 or reference-profitability inference is made.

## Evidence-class ledger

| Class | Used for | Count of material claims |
|---|---|---|
| **source-verified** | Every finding, gate result and trace statement in the 13 stage files and `findings-and-fixes.md` | all |
| **committed-artifact** | `CHANGELOG.md` / `lat.md` dated snapshots, read only as intent/context, never as proof of current behaviour | context only |
| **historical** | Prior audit folder format conventions; not used to establish status | none as evidence |
| **runtime-probed** | — | **0** (explicitly not authorized) |

## Seven gates applied per stage

| Gate | Summary of result across stages |
|---|---|
| Exposed | PASS for catalog identity, price triplet, tool uniqueness/provider visibility; FAIL for machinery schema parity (PP4-04). |
| Reachable | PASS for phases/cash/capacity/operator gates; FAIL for plant crop scope (PP4-02), un-lay-up (PP4-07), N visibility (PP4-08), pre-order lead disclosure (PP4-09). |
| Executed | PASS for dispatcher-to-handler control flow (read statically; not probed), work-order binding/queueing, Night systems; PARTIAL for seed consumed on queue (PP4-10), frozen-ground Night gate (PP4-13). |
| Effective | PASS for wear, breakdown, repair, fuel, settlement, stand creation; FAIL for calibration consequences (PP4-01), catalog rate authority (PP4-03). |
| Observable + recoverable | PASS for status/notice/enabling-tool coverage on most guards; FAIL for plant-scope and calibration enabling tools (PP4-01/02), caller-controlled frost (PP4-11). |
| Settled + durable | PASS for once-only ledger/NAV and per-tick invariants; FAIL for lease return (PP4-05), free condition NAV uplift (PP4-06). |
| Repeatable + economical | NOT VERIFIABLE economically (no probe); source-level repeatability partial due to PP4-05/07. |

## §4 specific verification checklist (source symbols confirmed present and traced)

- [x] `catalog/equipment.ts#parseEquipmentCatalog` (`:164-197`), `EQUIPMENT_OPERATIONS` (`:8-29`), `tools/registry/machinery.ts#machineryToolEntries` (`:180`) — one `potato_planter_4row` entry at `equipment.json:719-744`, `plant` capability, `[potato]`, 28-day lead, duplicate-ID guard.
- [x] `engine/equipment-acquisition.ts#buyMachine` (`:17-44`), `leaseMachineCostCents` (`:71-76`), `engine/machinery.ts#checkMachineConfigure` (`:463-524`), `headerCoversCrop` (`:527-532`) — power/capability/crop helpers located; crop scope not applied to `plant` (PP4-02).
- [x] `engine/machinery.ts#applyMachineWear` (`:175-198`), `weatherWearMultiplier` (`:95-118`), `breakdownHazard` (`:201-211`), `machineWorkRateFactor` (`:214-221`), `machineGrounded` (`:401-403`), `machineFuelBurnL` (`:971-994`), `machineHoursUntilService` (`:156-163`) — all have live callers.
- [x] `engine/machinery.ts#repairDowntimeDays` (`:554-582`), `repairQuoteCents` (`:585-597`), `tools/registry/machinery-repair.ts#repairToolEntries` (`:29-296`) — reachable (schema gap PP4-04).
- [x] `engine/machinery.ts#resaleValueAtCondition` (`:266-278`), `auctionRealisedGrossCents` (`:1195-1248`) — live and condition/hours/seed-derived.
- [x] `engine/machinery.ts#coldStartFailureRisk` (`:998-1009`), `machineColdExposureLossPct` (`:1011-1031`), `engine/machinery-system.ts#applyMachineLayUp` (`:990-1057`), `createMachinerySystem` (`:144-`), `runScheduledMaintenance` (`:1139-1205`), `applyCalibrationConsequences` (`:620-716`) — all run on real Night ticks; calibration consequence is notice-only (PP4-01).
- [x] `engine/calibration.ts#CALIBRATION_KINDS` (`:35-40`), `CALIBRATION_INTERVAL_DAYS` (`:56-63`), `planterSeedErrorPct` (`:233-235`), `engine/crop-completion.ts#applyCropWorkOrderCompletion` (`:439-` via `:1470`), `engine/crop-operations.ts#applyFieldOperationCompletion`, `engine/crop-quality.ts#potatoBlightQuality` (`:75-79`) — located and traced; the error helper never reaches the stand (PP4-01).
- [x] `tools/registry/machinery-configure.ts#configureToolEntries`, `tools/registry.ts#exportToolSchemas` (`:586-644`), `engine/observe.ts#buildObservation`, `engine/tick.ts#runTick` (`:80-103`), `engine/ledger.ts#postLedgerEntry` (`:132-`), `engine/scoring.ts#scoreFarmRun` (`:461-571`), `engine/state/invariants.ts#assertStateInvariants` (cash `:699-700`, machines `:795-903`) — located and traced.

## Caller / rollback / parity checks performed

- **Caller searches:** `headerCoversCrop`, `checkMachineConfigure`, `planterSeedErrorPct`, `unevenEmergencePenaltyPct`, `machineWorkRateFactor`, `machineFuelBurnL`, `COLD_WEAR_MULTIPLIER`, `MACHINE_SERVICE_DISTANCE_KM`, `recordMachineDistanceKm`, `applyCalibrationConsequences`, `applyMachineLayUp`, `machineColdExposureLossPct`, `coldStartFailureRisk`, `auctionRealisedGrossCents`, `nitrogen_reference_lb_ac`, `machineryLeaseNight`, `laidUp:false`/`layUpRequested:false`. Results recorded in the findings.
- **Rollback/non-destructive rejection:** handler rejection paths return the unmodified `state` object (sources cited in stage 12); `invokeBatch` rollback is documented in `lat.md/tools.md:17` but was not probed.
- **Duplicate registrations:** `TOOL_BY_NAME` asserts uniqueness (`tools/registry.ts:431-441`); exhaustive `name: '<tool>'` search found one registration each for the planter-relevant tools.
- **Schema parity:** generated closed schemas omit handler arguments (PP4-04); dispatch validation is broader (`runner/tool-validation.ts:54`) so source-level handlers still look live.
- **Caller-controlled economics/risk:** work-order width/speed (PP4-03), `forecastMinC` (PP4-11), `seedUnits` (PP4-10), auction reserve (agent choice, correctly bounded by engine), no-kind calibration (PP4-06).
- **Units/integers:** money and lot quantities are integer-guarded (`core/money.ts:34`; `invariants.ts:855-963`); `seedUnits` is not (PP4-10); `litres` is integer-guarded in `refuel` (`machinery-logistics.ts:194-197`).
- **ID uniqueness:** catalog duplicate-ID guard (`catalog/equipment.ts:170-177`), machine id `nextMachineId` + duplicate check (`tools/registry/machinery.ts:83-90,356-363`), auction listing id includes tick (`machinery-auction.ts:93-100`).
- **Phase/horizon:** planter acquisition M/A/E, maintenance E, status `*`; calibration interval 365 days; only one crop year is needed for the 28-day lead and 365-day planter interval.
- **Tick persistence:** invariants asserted at `tick.ts:103` and facade commits; `stateHash` recomputed (`lat.md/remediation-state.md:11-15`).

## Bottom line

**Overall: Partially functional.** Technical support is partial; economic viability is not verified (no authorized runtime probe, and two source-proven basis distortions). See `README.md` and `findings-and-fixes.md` for the ranked list (Critical 2 / High 5 / Medium 6 / Low 2).
