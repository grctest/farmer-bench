# 05 — Dead and duplicate code

Findings C-01…C-11. "Dead" here means unreferenced by any TypeScript file in the `tsconfig` program (which includes tests), not merely "not in a tick". "Duplicate" means overlapping logic that can drift.

## C-01 — 264 accepted unused exports, many documented as implemented farming behavior (Medium/High)

**Evidence.** `scripts/check-unused-exports.ts:20-67` flags exported values whose identifier appears in no other file in the program; `:70-87` is a ratchet that only fails on *new* unused exports. `scripts/unused-exports-baseline.json` currently accepts 264 entries. Farming-relevant examples, each also described in `lat.md`:

| Export | lat.md claim |
|---|---|
| `engine/care.ts:daysSinceFed`, `daysSinceWater`, `daysSinceInspection`, `herdIsNeglected`, `careDutyCoverage` | `[[community-welfare#Community and welfare#Animal care]]` |
| `engine/soil.ts:fieldCapacityMmForTexture`, `wiltingPointMmForTexture`, `infiltrationCapacityMm`, `compactionFactor`, `coverCropNitrogenCredit` | `[[crops#Crops and soil#Soil]]`, `[[crops#Crops and soil#Tillage strategy and field plans]]` |
| `engine/livestock-reserves.ts:allocateSequentialShares`, `hungerTierForShare`, `thirstTierForShare`, `reserveCoverageDays` | `[[nutrient-herd-detail#Nutrient management and herd detail#Reserves and mortality]]` |
| `engine/tile-drainage.ts:installTile`, `drainageTrafficabilityGain`, `decayTileCondition` | `[[land-water#Land, leases, and water#Drainage]]` |
| `engine/water-rights.ts:wellCapacityMm`, `irrigationVolumeLitres`, `ensureFieldWater` | `[[land-water#Land, leases, and water#Water rights]]`, `#Irrigation timing` |
| `engine/drying.ts:dryerBatchFuelGallons`, `dryerBatchHours`, `heatDamageShare` | `[[crop-operations#Crop operations#Hauling and storage]]` |
| `engine/events.ts:scoreEventResponse`, `stageForTick`, `isEventRevealed` | `[[events-markets#Markets and risks#Events]]` |
| `engine/fsa.ts:liquidationPriority`, `debtDischarge`, `isInsolvent` | `[[information-programs#Information, programs, and insurance#Insolvency and support]]` |
| `engine/financial-report.ts:buildBalanceSheetReport`, `buildCashFlowReport` | `[[finance#Finance and capital#Lifecycles and reports]]` |
| `engine/nutrient-recommendations.ts:*mrtnPriceRatioCheck*`, `legumeNitrogenCreditLbAc`, `phosphorusPotassiumLimeGuidance` | `[[nutrient-herd-detail#Nutrient management and herd detail#Recommendations]]` |
| `engine/scouting.ts:scoutingObservation`, `engine/strip-trials.ts:stripTrialCostCents`, `stripTrialOwnerHours` | `[[precision-agronomy#Precision agronomy#Scouting]]`, `#Strip trials` |
| `providers/prompt.ts:renderToolSignatures`, `tools/registry.ts:toolViewFor` | `[[providers#Providers#Prompt module]]`, `[[tools#Agent tools#Tool registry]]` |

**Impact.** Two risks: (a) the docs describe behavior no runtime path executes, so an agent's mental model is wrong; (b) the ratchet makes dead code invisible in review — it only grows. Note the check is token-based, so a name appearing in a comment counts as "referenced"; some entries may be more dead than the list suggests.

**Fix.** Triage the baseline into three buckets, with an owner and disposition for each:
1. **Wire** into a tool handler, observation, or Night pass (e.g. `renderToolSignatures` → F-01; `buildCashFlowReport` → P-06; `daysSinceFed/herdIsNeglected` into `get_herd_status`).
2. **Publish** via `public/` barrels with a documented consumer.
3. **Delete** with a changelog note.
Then regenerate the baseline and add a CI rule that the count never increases without an ADR.

**Lat.md refs:** `[[scripts-and-tooling#Scripts and tooling#Static type and module gates]]`, `[[testing#Testing#Architecture and size gates]]`, plus the specific domain docs in the table.

## C-02 — `@intentional-dead/@intentional-unwired` markers hide whole modules from the orphan gate (Medium)

**Evidence.** `scripts/check-orphan-modules.ts:45` skips any engine module containing `@intentional-dead`/`@intentional-unwired`. Marked modules: `compliance-system.ts:2`, `commands.ts:1`, `ancillary-income.ts:1`, `calibration.ts:2`, `equipment-acquisition.ts:1`, `spatial/weather-field.ts:11`, `season-seed.ts:1`. The `ancillary-income.ts:1` comment says "the tool path records ancillary income directly", but `cappedAncillaryIncomeCents` **is** used by `tools/registry/finance.ts:1412` while `ancillaryIncomeCents` is unreferenced.

**Impact.** The marker is a blanket exemption; partial wiring goes unexamined. Stale comments mislead future agents about which helper is authoritative.

**Fix.** Require a reason and a named consumer per marker, revalidate each release, and narrow the comment to the specific unused symbol rather than the whole module. For ancillary income, call `ancillaryIncomeCents` from the tool so there is one calculation.

**Lat.md refs:** `[[enterprise-economics#Enterprise economics#Ancillary income]]`, `[[scripts-and-tooling#Scripts and tooling#Verification scripts]]`.

## C-03 — Three instruction scorers and three worker quality numbers (Medium)

**Evidence.** `engine/task-assignments.ts:305-333` `scoreTaskInstruction`, `:339-350` `scoreWorkInstruction`, `runner/delegation.ts:87-95` `scoreDelegationInstruction`; quality numbers `task-assignments.ts:353-363`, `worker-performance.ts:37-39`, `worker-performance.ts:46-61`. Detailed in `03`, D-06.

**Fix.** One engine-owned scorer with option flags; one persisted `workerQuality` field feeding `workerSkillFactor`, `planChore`, and `delegationQuality`.

**Lat.md refs:** `[[runner-scripts#Scripted runs and runners#Delegation and detection]]`, `[[machinery-labor#Worker performance and coaching]]`.

## C-04 — Overlapping task status views (`get_delegation_status` vs `get_task_queue`) (Medium)

**Evidence.** `tools/registry/advanced-systems.ts#get_delegation_status` (`:135-184`) and `tools/registry/delegation.ts#get_task_queue` (`:98-119`) return different shapes for the same `taskAssignments`, and `get_delegation_status.supervisors` disagrees with `orgChart` (`:167-169` vs `engine/delegation.ts:86-105`). Detailed in `03`, D-09.

**Fix.** One `buildDelegationView(state)` helper in `engine/delegation.ts` reused by both tools and by observations.

**Lat.md refs:** `[[tool-catalog#Tool catalog#Machinery and labor]]`, `[[runner-internals#Runner internals#Scripted dispatch, competitors, play, stance]]`.

## C-05 — Three driver ids map to one scripted implementation (Medium)

**Evidence.** `runner/lifecycle-drivers.ts:567-578` routes `scripted_farm_year`, `survivalist`, and `oracle_partial` to the same call; `greedy_leveraged` adds only a borrow prelude (`:580-592`). Detailed in `04`, P-03/P-04.

**Fix.** Distinct implementations or explicit alias metadata; do not keep calibration bands that assume distinct behavior on identical code.

**Lat.md refs:** `[[runner-scripts#Scripted runs and runners#Lifecycle drivers]]`.

## C-06 — Duplicate foundation placeholder schema was removed, but the risk remains structural (Low)

**Evidence.** `tools/registry.ts:96-101` documents that a schema-only duplicate of `assign_task`/`configure_machine`/`pay_bonus` was deleted and that `registry/foundation.ts` is the single truth. `foundation.ts:53-126` still lists 9 placeholder tools, 8 wired and 1 not.

**Fix.** Keep a registry-level assertion that no tool name is defined in two entry groups (name uniqueness already exists at `registry.ts:321-331`, but only after spread; add a check on the raw entry arrays too).

**Lat.md refs:** `[[tool-plumbing#Tool plumbing#System tool groups]]`, `[[tools#Agent tools#Tool registry]]`.

## C-07 — Engine helper vs tool-path duplication for ancillary income (Low)

**Evidence.** `engine/ancillary-income.ts:1` marks the module unwired and `:39` `ancillaryIncomeCents` is unreferenced; `tools/registry/finance.ts:1412` calls only `cappedAncillaryIncomeCents`. `[[enterprise-economics#Enterprise economics#Ancillary income]]` documents `offFarmWageCents`, `customWorkMarginCents`, and the dominance guard as one system.

**Fix.** Call the engine helpers from the tool path and remove the marker once fully wired.

**Lat.md refs:** `[[enterprise-economics#Enterprise economics#Ancillary income]]`.

## C-08 — Explicit no-op comments in money and work-order paths (Low)

**Evidence.** `tools/registry/markets.ts:86` and `tools/registry/market-channels.ts:215`: "nothing pledges collateral today, so this is a no-op". `tools/registry-work-orders.ts:880`: "Absent registration is a no-op". `[[finance#Finance and capital#Lender covenants and collateral]]` documents real collateral pledges and `lienSaleGuard`.

**Impact.** An agent reading docs will expect collateral constraints on sales; the tool path does not apply them.

**Fix.** Wire `recordCollateralPledge`/`lienSaleGuard` into the sale tools, or state in `[[finance]]` that the runtime path does not enforce liens.

**Lat.md refs:** `[[finance#Finance and capital#Lender covenants and collateral]]`, `[[marketing-channels#Marketing channels#Forward contracts and collections]]`.

## C-09 — Observation tool documents behaviors that are "not implemented" (Low)

**Evidence.** `tools/registry/observe.ts:855` notes some soil-extractant behaviors "are not implemented" while the tool still returns data. `[[precision-agronomy#Precision agronomy#Soil testing]]` describes the full soil-test model.

**Fix.** Return a `PARTIAL_MODEL` code in the tool result data rather than silently omitting fields, or implement the extractants.

**Lat.md refs:** `[[precision-agronomy#Precision agronomy#Soil testing]]`, `[[error-model#Error model#Fallback warnings]]`.

## C-10 — `gradeTaskWork` computed but not stored (Medium)

**Evidence.** `task-assignments.ts:707` only call site; no `workQuality` field in `foundation-seams.ts:360-388`. Detailed in `03`, D-08.

**Fix.** Persist the grade and feed worker performance from it.

## C-11 — `clock`/`scoring`/`observation` declared in system order but never registered (Low)

**Evidence.** `engine/tick.ts:16-32` vs `engine/systems.ts:104,106-123`; no `name: 'scoring'`/`name: 'observation'` factories.

**Impact.** Cosmetic, but an implementer adding a system may assume these slots accept registered systems. The set-equality assertion (`tick.ts:76-78,102-116`) would then reject the new system.

**Fix.** Comment the three entries as reserved/reporting-only in `CANONICAL_SYSTEM_ORDER`, or move them to a separate documented list.

**Lat.md refs:** `[[simulation#Simulation core#Tick ordering]]`, `[[design-decisions#Design decisions#Comparability contracts]]`.

## Dead code that is *not* a problem

For accuracy: `scripts/check-orphan-modules.ts` passes because every engine module is imported somewhere, and the Night advance functions for the major optional seams are genuinely invoked (`01`, §4). The dead-code issue is concentrated in **unreferenced exports** and **documentation/code mismatch**, not in whole orphaned systems. Do not delete modules solely because they are absent from `CANONICAL_SYSTEM_ORDER`.
