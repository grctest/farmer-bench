# Consequence audit — dairy cow and milk

Audit the consequences of missed milking, mastitis and high SCC, udder neglect, milk-cooling and cold-chain failure, milk held too long, spoiled or tainted milk, dirty bulk tank, dry-off/lactation neglect, herd spread, processor refusal, discarded milk, replacement cost and persistent records.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Treat `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old audit text as current truth. `lat.md/livestock.md` and `lat.md/livestock-systems.md` are the relevant design readings.
2. Work source-first. Read the current animal catalog and dairy/livestock implementation before `prompt_results/`. Prior reports are historical leads only and cannot prove reachability or behavior.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence; a projection is not a milkLot settlement.
4. Record seed, ruleset, opening scenario, observability/detail level, perturbation, difficulty, stance and horizon. Default: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat seeds `2` and `3`; use 730 days for persistent SCC/dry-off/hold carry-over and `realism_v1` only where its extra seams matter. Individual detail adds per-cow dairy rows through `dairyPerCow`/`advanceDairyCows`.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls/hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and positive/negative regressions.
7. Prior `prompt_results/` audits are historical. Produce a `Resolved since prior audit` subsection in `findings-and-fixes.md` naming each previously-reported finding as resolved (with implementing symbol) or still-open with current evidence.

## 2. Scope and per-asset coverage matrix

Catalog id is `dairy_cow`. Opening `LIVESTOCK` contains only `H-001` layer, so a dairy herd must be bought through `buy_livestock` and its generated `herd.id` recorded. Manure facility ids `facility_dairy_freestall_medium` and `facility_dairy_freestall_large` are the freestall anchors; `water_system` and the milking parlor/bulk tank are coupling structures.

| Entity / current id | Required coverage | Upkeep, prevention and checks | Failure, spread and recovery focus |
|---|---|---|---|
| Dairy cow and milk lot `dairy_cow` | Buy `dairy_cow` (6-40 head); `freestall/parlor + bulk tank`; 22 kg feed/80 L water, 25 product units/head; 283 d gestation, 305 d lactation, 60 d dry; products `milk`, `beef-calf`, `cull-cow`, `manure` | Timely milking sessions, udder hygiene and SCC test, dry-off and rebreeding, TMR and water, bedding/pen cleaning, cooler service and thermostat, bulk-tank temperature, health programme | Missed milking, mastitis/SCC, udder health, cooling/cold-chain failure, milk held too long, spoiled/tainted milk, bulk-tank hygiene, dry-off/lactation neglect, diseased cow spreads to herd, processor refusal, dumped milk, replacement cost, persistent records |

Do not mark the row complete until immediate damage, delayed degradation, propagation, year-boundary persistence, observation, paid recovery, valuation/refusal and settlement each have an explicit verdict.

## 3. Design reading and exact source anchors

- Catalog and opening state: `src/farmbench/catalog/data/animals/animals.json`; `src/farmbench/catalog/animals.ts#loadAnimalCatalog`, `#parseAnimalCatalog`; `src/farmbench/catalog/schemas.ts#ANIMAL_IDS`; `src/farmbench/engine/scenario.ts#LIVESTOCK`, `#STRUCTURES`, `#buildStartingState`; `src/farmbench/engine/state/herd-state.ts#HerdState`; `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`.
- Milking and lactation: `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`, `#lactationCurveFraction`, `#missedMilkingFactor`, `#milkCollectValueCents`, `#shouldDryOff`, `#dryOffEconomics`, `#rebreedingStatus`; `src/farmbench/engine/livestock-cohorts.ts#dairyPerCow`, `#advanceDairyCows`; `src/farmbench/engine/livestock-breeding.ts#milkResponseToFeedKg`.
- Udder health and SCC: `src/farmbench/engine/dairy-operations.ts#mastitisSccUplift`, `#milkGrade`, `#milkSccDiscountFactor`, `#deriveMilkComponents`, `#milkComponentPricing`, `#MILK_SCC_THRESHOLDS`; `src/farmbench/engine/herd-health-programme.ts#HEALTH_TASKS`, `#runHealthDiagnostic`, `#dueHealthTasks`, `#healthProgrammeCoverage`; `src/farmbench/engine/livestock-disease.ts#DAIRY_ADDED_PATHOGENS`, `#advanceHerdDisease`, `#herdQuarantined`.
- Cold chain and tank: `src/farmbench/engine/dairy-operations.ts#dairyTankTick`, `#nextTankTempC`, `#headWeightedTankTempC` (head-weighted temp authority across commingled herds), `#tankCoolingOk`, `#TANK_TEMP_SAFE_MAX_C`, `#TANK_TEMP_FULL_DUMP_C`, `#tankDumpNotice`, `#tankDumpShare`, `#milkSpoilageShare`, `#bulkTankObservation`, `#bulkTankCoolerCapacityCPerTick`, `#coolerForHerdWithTank`, `#COOLER_SERVICE_COST_CENTS`; `src/farmbench/engine/livestock-reportable.ts#dairyHpaiMilkHoldTicks`, `#applyDairyHpaiMilkHold`, `#milkHoldStatus`.
- Sale, refusal and settlement: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `#speciesForLivestockProduct`, `#PRODUCT_PRICE_ARGS`; `src/farmbench/engine/dairy-operations.ts#milkSettlementValueCents`, `#milkSettlementMultiplier`, `#dumpedMilkLossCents`; `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`; `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#LotWithdrawalProbe`.
- Welfare, care and records: `src/farmbench/engine/care.ts#careStatus`, `#herdIsNeglected`, `#penCleaningDueDays`, `#daysSinceBedding`; `src/farmbench/engine/livestock-welfare.ts#herdWelfare`, `#welfareBand`, `#welfarePremiumMultiplier`, `#procedureSaleMultiplier`; `src/farmbench/engine/livestock-health.ts#recordTreatment`; `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`; `src/farmbench/engine/observe.ts#buildObservation`, `#HerdObservation`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.

## 4. Numbered causal-chain method

1. **Baseline** — record herd id, head, value, lactation day, daily milk kg, SCC/grade, tank temperature and cooler capacity, component tests, dry-off/rebreeding status, care stamps, withdrawal/hold state and opening NAV.
2. **Trigger** — name the reachable omission: skip a milking session, skip udder hygiene or SCC test, fail the cooler, hold milk too long, leave a dirty bulk tank, overrun dry-off, or introduce a diseased cow.
3. **Immediate effect** — identify the first persisted mutation in milking factor, yield, SCC/grade, tank temperature, hold stamp, treatment/withdrawal record or liability.
4. **Delayed degradation** — derive compounding missed-session loss, mastitis/SCC uplift, component discount, passive tank heat leak, spoilage share, full-dump threshold and dry-off overrun under clamps and integer settlement.
5. **Spread** — trace the real coupling: a high-SCC or HPAI cow contaminates the common tank and the rest of the herd's milk; a failed cooler spoils every commingled lot; a cull cow sale and calf outlet carry the same health truth; shared crew and milkhouse capacity constrain recovery.
6. **Persistence** — prove what survives tick, phase and year boundaries: SCC/grade, mastitis and treatment records, withdrawal, milk hold, tank/dump stamps, lactation and dry-off state, dumped-lot history and cull records.
7. **Observation** — identify the first status/alert from `bulkTankObservation`, `tankDumpNotice`, `dueHealthTasks`, `milkHoldStatus`, `careStatus` and `buildObservation` that discloses cause, severity, affected ids, deadline and enabling tool before the tank is dumped.
8. **Recovery** — identify the paid action: restore milking cadence, udder treatment with withdrawal, SCC/vet diagnostic, cooler service, tank cleaning, dump the load, enforce dry-off, or cull and replace; prove once-only effects and residual damage.
9. **Value and refusal** — trace `milkSettlementValueCents`, `milkSccDiscountFactor` and `sellLivestockProduct` to a processor that refuses or discounts warm, high-SCC, positive-screen or held milk; a diseased cow's milk must not pay premium at any outlet.
10. **Settlement** — reconcile milk lot quantity, dumped share, cash, receivables, veterinary liability, replacement purchase and NAV exactly once across duplicate collection/hold hooks and replay.
11. **Bypass attempts** — try a caller fat/protein/SCC/grade label, another buyer, direct sale, processing, donation/feed diversion, insurance, salvage or forced sale; the same persisted gate must apply, and a caller label may only lower a grade.
12. **Verdict** — classify each chain and the overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for dairy cow and milk |
|---|---|
| 1. Triggerable and reachable | Public `buy_livestock`, `manage_livestock`, health-programme, tank/cooler, milk-screen and Night paths reach every missed-milking, mastitis, cold-chain and hold case. |
| 2. Immediate and stateful | First material effect changes persisted yield, SCC/grade, tank temperature, hold, treatment or liability state. |
| 3. Progressive and bounded | Missed-session loss, SCC uplift, spoilage, dump share and dry-off overrun accrue under clamps with integer quantity and cash. |
| 4. Propagating | One diseased cow reaches the common tank, the rest of the herd's milk, the calf/cull outlets, shared crew and milkhouse capacity. |
| 5. Persistent | SCC, mastitis, withdrawal, hold, tank/dump stamps, lactation/dry-off and replacement records survive tick, phase and year boundaries. |
| 6. Observable and actionable | Tank and herd observations, dump notices, health alerts and milk-hold status disclose cause, severity, ids, deadline and enabling tool in time. |
| 7. Recoverable at real cost | Milking cadence, udder treatment, diagnostic, cooler service, cleaning, dumping, dry-off and replacement are reachable, bounded and charged once. |
| 8. Valued and refused correctly | Every milk outlet consumes the same collection-time SCC, grade, temperature, screen and hold truth; a buyer refuses abnormal milk. |
| 9. Settled and durable | Lot removal, dumped share, cash, receivables, vet liability, replacement cost and NAV post once and survive replay/rollover. |
| 10. Repeatable and economical | A second lactation/year reaches terminal state without harness faults; guard paths fail safely and support cost is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failure and delayed-consequence coverage

### Required upkeep matrix

- Milk on schedule; prove `missedMilkingFactor` removes 15% per missed session and cannot be repaid by a later double session.
- Run SCC test and udder checks through `HEALTH_TASKS`; verify a measured SCC above the published threshold records mastitis and a treatment withdrawal.
- Service the cooler and keep the bulk tank below `TANK_TEMP_SAFE_MAX_C`; verify `nextTankTempC` passive leak, `headWeightedTankTempC` as the temp authority (not a caller-supplied reading), `bulkTankCoolerCapacityCPerTick` and `tankDumpNotice` at `TANK_TEMP_FULL_DUMP_C`.
- Respect 305-day lactation, 60-day dry-off and rebreeding wait; verify `shouldDryOff`, `dryOffEconomics` and `rebreedingStatus` read persisted clocks.
- Audit bedding/pen hygiene, water, TMR, vet-script gating and replacement purchase as costed alternatives to a dumped load.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail the cooler or tank thermostat during a warm spell; verify temperature climb, spoilage share, full-dump notice and no free recovery. |
| Misuse | Skip repeated milkings, overrun dry-off, dose an unapproved product, or relabel a high-SCC lot; trace yield, SCC, withdrawal and refusal consequences. |
| Wrong configuration | Install an undersized cooler, omit the tank seam, scope treatment to wrong ids, or pass a caller `grade`/`scc`; verify rejection or priced consequence. |
| Contamination | Introduce a mastitic or HPAI cow, a positive antibiotic screen or a dirty tank; trace commingled-lot hold and refusal through every outlet. |
| Fire | Trace a milkhouse/parlor fire to real cows, milk lots, structure and liability state; if no dairy-fire consequence exists, record the gap explicitly. |
| Spill | Trace a milk or wash-water spill, containment, cleanup cost and water/soil spread; do not infer a spill from a dump alone. |
| Structural | Break a parlor stall, bulk tank, water line or barn stall; verify capacity gating, exposure and repair cost. |
| Safety | Test operator skill, treatment precision, restricted products without vet script, fatigue and injury availability; verify incident/liability consequences. |

### Delayed degradation and spread

Prove or refute: each missed milking permanently removes yield that a later session cannot restore; mastitis lifts SCC and discounts or rejects the lot; warm milk spoils and then triggers a full tank dump; a positive screen blocks the whole commingled load; HPAI adds a calibrated milk hold; an overrun lactation delays dry-off and rebreeding; a single diseased cow makes the rest of the tank unsaleable. Worst case: cooler failure plus mastitis plus a hold dumps the tank, the processor refuses the herd's milk, and the cow is culled at a loss with a replacement to buy.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of SCC, mastitis, treatment/withdrawal, hold, lactation day, dry-off/rebreeding clocks, dumped-lot history, care ages or cull/replacement records. Verify a new lactation does not erase a persisted residue or quarantine gate.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for a missed session, rising SCC, tank temperature, cooler service, dump notice, milk hold and positive screen; record `enablingTool` and whether it resolves before the load is lost.
- Compare timely milking, udder treatment, SCC/vet diagnostic, cooler service, tank cleaning, dump, dry-off enforcement and cull/replace. Reconcile cash, labour, milk quantity, withdrawal and residual value.
- Trace `milkSettlementValueCents` and `sellLivestockProduct` from collection-time SCC, grade, temperature, screen and hold truth. A caller-supplied fat/protein/SCC/grade argument can only lower a grade, never upgrade warm or rejected milk.
- Attempt to launder a rejected or dumped lot through another buyer, direct sale, processing, donation/feed diversion, insurance, salvage or forced sale. Every outlet must consume the same gate.
- Verify duplicate collection, dump, hold, screen and settlement hooks cannot double-post cash, double-remove quantity or double-charge a dump.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Miss repeated milking sessions | Yield loss and factor persist with no free double-session recovery. |
| N2 | Let SCC and mastitis go untreated | Mastitis records, grade discount and withdrawal persist and spread to the tank. |
| N3 | Fail the cooler through a warm night | Tank temperature, spoilage share and full-dump notice reach real state. |
| N4 | Commingle one HPAI or positive-screen cow's milk | Whole lot is held/refused with enabling action; caller clear-flags ignored. |
| N5 | Hold milk past the dump threshold, then sell | Processor refuses the warm load; no premium from a caller grade label. |
| N6 | Carry SCC, hold and lactation state across year rollover | No silent reset, duplicate dump charge or weaker-outlet laundering. |
| N7 | Cull and replace a diseased cow, then resell her milk/carcass | Buyer/collateral uses persisted history without NAV compounding. |
| N8 | Warm the tank past the safe max, then sell before the dump | `headWeightedTankTempC` triggers the temp block and `tankDumpNotice`; the load is refused or dumped; a caller temp label cannot clear it. |
| P1 | Milk on schedule with a serviced cooler | Full yield and premium grade with real paid upkeep. |
| P2 | Pay for udder treatment, diagnostic and tank cleanup | Bounded paid recovery restores grade once and preserves withdrawal/history. |
| P3 | Run SCC and health programme before exposure | Coverage reduces mastitis/hold risk without minting value. |

Every finding must add its own positive/negative regression pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit only the `dairy_cow`/milk enterprise plus shared systems strictly as coupling paths; do not turn this into a general crop, finance or weather audit.
- Do not invent ids, cooler paths, screen actions, fire/spill paths or buyer gates. Generated `herd.id` and milk lot ids must come from persisted state.
- Distinguish catalog species id, generated herd id, per-cow ids, milk lot identity, tank hold and buyer/processor ids.
- Do not count a helper, notice, projection or capability as live without a caller; a projected yield or advisory notice is not a settlement.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, the shared README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/animals/03-dairy-cow-and-milk/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass through another buyer, relabeling, donation, processing or forced sale.
