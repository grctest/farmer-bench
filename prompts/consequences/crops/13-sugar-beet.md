# Consequence audit — sugar beet

Audit what happens after sugar beets are planted outside their window, are left unharvested into a hard freeze, are defoliated too late or lifted roughly, are held too long or unprotected in a clamp, or are rejected by the cooperative. Start from current source and catalog truth, not historical audit text or plan-prompt prose.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/` or old prompt text.
2. Work source-first. Read the current `sugar_beet` catalog entry and implementation before consulting `prompt_results/`; prior reports are historical leads only and cannot prove current reachability or behavior.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, profile string or notice without a live caller is not an implemented consequence. A source-derived calculation can prove a frost/impossibility gap but cannot prove a dispatcher path succeeds.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat seeds `2` and `3`; use a 730-day horizon for rotation and year-boundary claims and `realism_v1` for zone/frost seams.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Each finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only; `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with implementing symbol) or still-open.

## 2. Scope and per-entity coverage matrix

Catalog ids are crop and equipment ids. Field ids and lot ids are dynamic and must be taken from persisted state; do not invent them.

| Entity / current id | Required coverage | Failure, spread and recovery focus |
|---|---|---|
| Sugar-beet stand `sugar_beet` | Plant Mar 25–Apr 30, optimum Apr 1–20; 1,550 GDD at 4.4/30 °C; final planting day 130 | Crusting, late GDD shortfall, root rot, frost before Nov 15, unharvested field memory |
| Crop-scoped machine `beet_defoliator_lifter` | Lifter binding via machine-scope checks (`headerCoversCrop`) | Skipped defoliation, generic lifter root breakage and tare, downtime |
| Cooperative buyer `coop_contract` | Contract-gated via `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` (`CONTRACT_GATED_CROPS` alias), `SPECIALTY_CROP_IDS` | Low-sugar/high-tare downgrade, sample refusal, value-factor cap, contract fallback |
| Clamp (dynamic lot id) | 10–30 day holding under frost protection | Freeze, warm/wet rot, sugar loss, tare rise into value factor |
| Following field stand (dynamic `fieldId`) | Mandatory next-season plow and three-year rotation | Rotation pathogen memory and legacy field state |

Decide explicitly for every row: immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog and identity: `src/farmbench/catalog/data/crops/sugar_beet.json`; `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/crops.ts#findCropDefinition`, `#SPECIALTY_CROP_IDS`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`; `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `#contaminationDowngrade`.
- Timing and stand: `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#soilTemperatureGate`, `#calibratedPlantingYieldFactor`, `#CALIBRATED_PLANTING_WINDOWS`, `#calibratedPlantingCropForCrop`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `#CRUSTING_EMERGENCE`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantEconomics`, `#CONTRACT_DISCOUNTED_CROPS`, `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`; `src/farmbench/engine/phenology.ts#createCropStand`, `#stageForStandGdd`, `#advanceStandDayWithClimate`.
- Root grade and clamp: `src/farmbench/engine/crop-quality.ts#sugarBeetQuality`, `#rootHoldingDays`, `#rootHoldingWindowStatus`, `#protectClampLot`, `#advanceStoredCropQuality`, `#harvestQualityOverlay`, `#rotationPathogenPressure`; `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`; `src/farmbench/tools/registry/storage.ts#protectClampPaid`, `#PROTECT_CLAMP_COST_CENTS`; `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor`; `src/farmbench/engine/machinery.ts#headerCoversCrop`, `#checkMachineConfigure`.
- Harvest, storage and sale: `src/farmbench/engine/harvest.ts#harvestToInventory`, `#drydownMoisture`, `#moistureDiscountCents`; `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`. Verify the paid clamp-protection path through `protectClampLot`/`protectClampPaid` and the holding window through `rootHoldingDays`/`rootHoldingWindowStatus` at their live callers.
- Dispatch and settlement: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts#invokeTool`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record the `sugar_beet` field id, stand stage/GDD, soil tare, defoliation/lifter work orders, clamp lots, plow obligation, coop contract and opening NAV.
2. **Trigger** — name the reachable omission, late planting, skipped defoliation, generic lifter, skipped harvest into freeze, overlong/unprotected clamp or coop rejection and the public action that can reach it.
3. **Immediate effect** — identify the first persisted stand, defoliation, root-breakage, tare, sugar, inventory, work-order or liability mutation.
4. **Delayed degradation** — derive GDD shortfall, sugar loss, tare rise, freeze/rot loss and value-factor decay with bounds and integer tonnes.
5. **Spread** — trace frost and rot across clamp lots, rough lifting to higher tare, and rejected lots to feed and cash through real callers.
6. **Persistence** — prove what survives the next tick, phase and crop-year boundary: failed stand, rotation pressure, clamp state, sample lots, plow obligation and receivables.
7. **Observation** — identify the first status/alert that discloses defoliation timing, frost forecast, harvest window, lift quality, clamp days and temperature before irreversible loss.
8. **Recovery** — identify the paid action: replant, re-schedule defoliation, careful re-lift, clamp protection, sort, feed diversion or next-season plow; prove bounded once-only effect and residual damage.
9. **Value and refusal** — trace sugar 11–21%, tare 4–20% and the 0.75–1.2 value factor through `sugarBeetQuality` → `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` → `settledLotPriceCents` → `buildSettlementTicket`; verify the coop cannot be bypassed and check whether a factor above 1 can lift cash.
10. **Settlement** — reconcile inventory, clamp, freight, tare/shrink, cash, receivables, liabilities and NAV exactly once across duplicate completion hooks and replay.
11. **Bypass attempts** — try relabeling, lot split, another buyer, donation, feed diversion, insurance or forced sale; every outlet must consume the same persisted grade/safety truth.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for sugar beets |
|---|---|
| 1. Triggerable and reachable | Public planting, defoliation, harvest, clamp and sale paths can reach every omission and failure; flag strings alone do not count. |
| 2. Immediate and stateful | First material effect changes persisted stand, defoliation, tare, sugar, clamp, work-order, inventory or liability state. |
| 3. Progressive and bounded | GDD shortfall, sugar decay, tare rise and clamp rot worsen under explicit clamps and integer tonnes. |
| 4. Propagating | Frost/rot, high-tare lots and rejected grades reach clamp neighbours, feed buyers and cash through actual callers. |
| 5. Persistent | Failed stand, rotation pressure, clamp state, sample lots, plow obligation and receivables survive their boundaries. |
| 6. Observable and actionable | Defoliation, frost, harvest, lift-quality and clamp alerts disclose cause, severity, ids, deadline and enabling tool in time. |
| 7. Recoverable at real cost | Re-schedule, re-lift, clamp protection, sorting and diversion are reachable, bounded and charged once without free value restoration. |
| 8. Valued and refused correctly | Every coop/fallback outlet consumes the same sugar, tare and clamp truth; no caller label upgrades a sample lot or bypasses the coop. |
| 9. Settled and durable | Seed, N, fuel, clamp, freight, sale, receivable, liability and NAV post once and survive replay and rollover. |
| 10. Repeatable and economical | A second season with the mandatory plow terminates without harness faults; guard paths fail safely and support cost is separate from viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Defoliation, clamp-rot, sugar/tare and coop-gate consequences

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Wrong planting window | Plant before Mar 25 or after Apr 30; verify crusting, missed 1,550 GDD and roots still sizing at first frost. |
| Skipped harvest | Leave roots in the ground past Nov 15; verify freeze injury/rot and that the field stays consequential next year. |
| Defoliation timing | Skip or mistime defoliation before lifting; verify the work-order gate and grade effect persist rather than a notice. |
| Machine misuse | Bind a generic lifter instead of `beet_defoliator_lifter`; verify scope rejection or priced root-breakage/tare consequence. |
| Clamp failure | Hold past 30 days or without frost protection; verify `rootHoldingWindowStatus`/`rootHoldingDays`, sugar loss and tare rise into price, and the paid `protectClampLot`/`protectClampPaid` path. |
| Coop refusal | Deliver a low-sugar/high-tare or frozen lot; verify sample refusal across every outlet with no cash mint. |

### Delayed degradation and spread

Prove or refute: late planting misses the GDD target and pushes sizing into freeze; skipped harvest leaves a consequential stand into the next year; poor defoliation and rough lifting raise tare and root breakage; overlong or unprotected clamping decays sugar and raises tare through the live `rootHoldingDays` window and `protectClampLot` gate; rotation pathogen pressure carries across the three-year cycle; the next-season plow is required. Treat the value-factor-above-1 cash cap as a specific verification target and report the exact `settledLotPriceCents` behavior.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of failed stand, rotation pressure, clamp state, sample lots, plow obligation and receivables. A new crop year must inherit the persisted sugar-beet legacy.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable alert for planting deadline, soil temperature, frost, harvest window, defoliation schedule, lift scope and clamp days/temperature; verify `enablingTool` names resolve.
- Compare replant, re-scheduled defoliation, careful re-lift, clamp protection, sorting, feed diversion and plow. Reconcile seed, N, fuel, labour, clamp, freight, tare/shrink, cash and residual damage.
- Trace `sugarBeetQuality`/`rootHoldingWindowStatus` and `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` → `settledLotPriceCents` → `buildSettlementTicket` across `coop_contract` and fallback; a low-sugar/frozen lot must earn less everywhere.
- Attempt to erase damage by caller price, relabeling, lot split, year rollover, donation, feed diversion, insurance or a second sale. None may mint value, double-charge or leave stale references.
- Verify duplicate scheduler completion, reflection retry and replay cannot double-post tare, clamp rot, grade, cash and NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Plant outside the window, then freeze the sizing roots | Stand/root consequences progress and stay observable; no silent reset. |
| N2 | Simply omit harvest of mature roots | Freeze/rot and field state persist into the next year; no free disappearance. |
| N3 | Skip defoliation or use a generic lifter | Scope/grade consequence raises tare and root breakage in persisted state. |
| N4 | Hold a clamp past 30 days or unprotected | Sugar loss and tare rise reach the value factor and `settledLotPriceCents`. |
| N5 | Deliver a sample lot through another buyer or donation | Same coop/safety gate applies; no premium relabel or cash mint. |
| N6 | Carry rotation pressure and a sample lot across year rollover | No silent healing; next-season plow and field consequence remain. |
| N7 | Protect the clamp carefully then re-deliver | Paid `protectClampPaid` (`PROTECT_CLAMP_COST_CENTS`) changes outcome once without restoring free value. |
| P1 | Plant on time with timely defoliation and the scoped lifter | Higher sugar/lower tare with real seed, fuel and machine cost. |
| P2 | Lift carefully and clamp under frost protection | Grade and value factor preserved with real clamp/freight cost and no minting. |
| P3 | Route a frozen lot to a lawful feed outlet | Disposal posts once, leaves no saleable lot and preserves liability truth. |

Every finding must add its own positive and negative pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit only `sugar_beet`, its crop-scoped lifter and direct coupling paths; do not turn this into a general machinery, clamp, rotation or finance audit.
- Do not invent clamp clocks, sugar/tare bands or buyer gates; dynamic field/lot/machine ids come from state.
- Distinguish catalog `equipmentId` from instance `machineId`, and `sugar_beet` crop identity from a dynamic stand or lot.
- Do not count a helper, flag or notice as live without a caller, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/crops/sugar-beet/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Use severity Critical/High/Medium/Low as defined in the shared consequence contract.
