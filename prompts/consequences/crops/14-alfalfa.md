# Consequence audit — alfalfa

Audit what happens after an alfalfa stand is seeded too late into winterkill, is left unharvested or cut late, is rain-damaged or wet-baled, is thinned by repeated cutting pressure, or is rejected at the forage buyer. The defining concern is multi-year persistence: stand decline and soil legacy that survive the crop-year boundary. Start from current source and catalog truth, not historical audit text or plan-prompt prose.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/` or old prompt text.
2. Work source-first. Read the current `alfalfa` catalog entry and implementation before consulting `prompt_results/`; prior reports are historical leads only and cannot prove current reachability or behavior.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, profile string or notice without a live caller is not an implemented consequence. A source-derived calculation can prove an establishment/grade gap but cannot prove a dispatcher path succeeds.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat seeds `2` and `3`; use a 730-day horizon (or longer) for stand-age decline and year-boundary claims and `realism_v1` for zone/weather seams.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Each finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only; `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with implementing symbol) or still-open.

## 2. Scope and per-entity coverage matrix

Catalog ids are crop and equipment ids. Field ids, stand ids and lot ids are dynamic and must be taken from persisted state; do not invent them.

| Entity / current id | Required coverage | Failure, spread and recovery focus |
|---|---|---|
| Alfalfa stand `alfalfa` | Seed Aug 10–Sep 10, final planting day 250; 1,000 GDD per cut at 5/30 °C; cuts in months 5, 6, 8, 9 | Late seeding/winterkill, stand thinning, missed cuts, age decay to floor, unharvested stand memory |
| Crop-scoped forage cutter `forage_cutter` | Cutting binding via machine scope and bale loop (`forage.ts`) | Generic combine misuse, rain on windrow, cutter downtime and missed cut |
| Follower stand (dynamic `fieldId`) | +2% rotation quality via `rotationQualityCreditEligibleSuccessor` | Soil legacy and stand decline carried to the next crop |
| Forage buyers `processor`, `feed_mill`, `coop_contract` | `SPECIALTY_CROP_IDS`; US No.1/No.2/sample grade gate | Rain-damaged/wet-bale downgrade, sample refusal, `CONTRACT_FALLBACK_FACTOR` |
| Hay store (dynamic lot id) | Bale at 14–16% moisture, safe band 15–18%, severe near 22% | Wet-bale combustion hazard, rot, grade decay into price |

Decide explicitly for every row: immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog and identity: `src/farmbench/catalog/data/crops/alfalfa.json`; `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/crops.ts#findCropDefinition`, `#SPECIALTY_CROP_IDS`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`; `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `#contaminationDowngrade`.
- Stand persistence: `src/farmbench/engine/crop-quality.ts#alfalfaEstablishmentFactor`, `#alfalfaStandAgeFactor`, `#alfalfaForageQuality`, `#rotationQualityCreditEligibleSuccessor`, `#rotationPathogenPressure`, `#advanceStoredCropQuality`, `#grainGradeAfterStorageDays`; `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents`; `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`; `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`. Use the catalog 15,000¢/t spot price (`alfalfa.json#base_price`) as authority alongside the source `alfalfaStandAgeFactor`; report any drift as a gap.
- Timing and stand: `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#soilTemperatureGate`, `#calibratedPlantingYieldFactor`, `#CALIBRATED_PLANTING_WINDOWS`, `#calibratedPlantingCropForCrop`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `#CRUSTING_EMERGENCE`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantEconomics`, `#FLOWERING_HEAT_RULES`, `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`; `src/farmbench/engine/phenology.ts#createCropStand`, `#stageForStandGdd`, `#advanceStandDayWithClimate`.
- Harvest, bale and sale: `src/farmbench/engine/forage.ts`; `src/farmbench/engine/harvest.ts#harvestToInventory`, `#drydownMoisture`, `#moistureDiscountCents`; `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`; `src/farmbench/engine/drying.ts#safeStorageMoisture`, `#mycotoxinRiskIndex`; `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`; `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor`.
- Dispatch and settlement: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`; `src/farmbench/tools/registry-work-orders.ts` (`COVER_TERMINATION_CROP_IDS` covers `alfalfa`); `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts#invokeTool`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record the `alfalfa` field/stand id, stand age, stage per cut, soil pH, cutting work orders, hay lots, follower field and opening NAV.
2. **Trigger** — name the reachable omission, late seeding, winterkill, skipped or late cut, rain on windrow, wet baling, repeated cutting pressure or buyer rejection and the public action that can reach it.
3. **Immediate effect** — identify the first persisted stand-age, establishment, cut-quality, bale-moisture, inventory, work-order or liability mutation.
4. **Delayed degradation** — derive stand thinning, forage-quality loss, rain damage, combustion hazard and grade decay with bounds and integer tonnes.
5. **Spread** — trace stand decline and +2% rotation quality to the follower field, wet bales to shared hay storage, and rejected lots to buyers and cash through real callers.
6. **Persistence** — prove what survives the next tick, phase and crop-year boundary: stand age to the floor, thinned stand, missed-cut history, rotation legacy and receivables.
7. **Observation** — identify the first status/alert that discloses stand age, winterkill, cut window, rain forecast, bale moisture and enabling tool before irreversible loss.
8. **Recovery** — identify the paid action: re-seed, re-cut, re-condition bales, divert, or terminate and rotate; prove bounded once-only effect and residual damage.
9. **Value and refusal** — trace `alfalfaForageQuality` grades and bale moisture through `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` → `settledLotPriceCents` → `buildSettlementTicket`; a sample or wet-baled lot must earn less and face refusal.
10. **Settlement** — reconcile seed, cutting, baling, freight, sale, receivable, liability and NAV exactly once across duplicate completion hooks and replay.
11. **Bypass attempts** — try relabeling, lot split, another buyer, donation, feed diversion, insurance or forced sale; every outlet must consume the same persisted grade/safety truth.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for alfalfa |
|---|---|
| 1. Triggerable and reachable | Public seeding, cutting, baling and sale paths can reach every omission and failure; flag strings alone do not count. |
| 2. Immediate and stateful | First material effect changes persisted stand age, establishment, cut-quality, bale-moisture, work-order, inventory or liability state. |
| 3. Progressive and bounded | Stand-age decay, thinning, rain damage and bale rot worsen under explicit clamps and integer tonnes. |
| 4. Propagating | Stand decline, +2% rotation legacy and wet/downgraded lots reach follower fields, hay storage, buyers and cash through actual callers. |
| 5. Persistent | Stand age to the floor, thinned stand, missed-cut history and rotation legacy survive their documented year boundaries. |
| 6. Observable and actionable | Stand-age, winterkill, cut-window, rain and bale-moisture alerts disclose cause, severity, ids, deadline and enabling tool in time. |
| 7. Recoverable at real cost | Re-seed, re-cut, re-condition, divert or terminate are reachable, bounded and charged once without free full-value restoration. |
| 8. Valued and refused correctly | Every forage outlet consumes the same grade and bale-moisture truth; no caller label upgrades a sample or wet-baled lot. |
| 9. Settled and durable | Seed, lime, cutting, baling, freight, sale, receivable, liability and NAV post once and survive replay and rollover. |
| 10. Repeatable and economical | A second and third season reach terminal state without harness faults; guard paths fail safely and support cost is separate from viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Stand decline, winterkill, cutting and hay-moisture consequences

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Wrong planting window | Seed before Aug 10 or after Sep 10; verify `alfalfaEstablishmentFactor`, poor root reserves and winterkill risk. |
| Skipped harvest | Leave a mature cutting unharvested; verify bloom-stage quality loss and that the stand stays consequential into next year. |
| Late cut | Cut past the window; verify `alfalfaForageQuality` loss, lodging and a missed next cut in persisted state. |
| Rain on windrow / wet bale | Cut into rain and bale above 22%; verify grade decay, `siloHeatingRisk` combustion hazard and refusal rather than silent acceptance. |
| Stand thinning | Repeat cutting pressure and let age advance; verify `alfalfaStandAgeFactor` decay to the 0.65 floor and stand value loss. |
| Machine misuse | Bind a generic combine instead of `forage_cutter`; verify scope rejection or priced regrowth/cut-quality consequence. |

### Delayed degradation and spread

Prove or refute: late seeding raises winterkill and thin stands; a skipped or late cut degrades forage quality and reduces root reserves; rain on the windrow and wet baling push a lot to sample and a combustion hazard; stand age decays season over season to the floor and reduces `perennialStandValueCents`; the +2% rotation quality legacy reaches the follower field. Verify every cut lot is independently graded and that the stand regrows after a legitimate cut rather than being destroyed. Report the documented decay-rate and price discrepancies as source-vs-prompt drift.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of stand age, thinning, missed cuts, winterkill, bale state, rotation legacy and receivables. A new crop year must inherit the persisted perennial stand; this is the central multi-year persistence test.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable alert for seeding deadline, soil temperature, stand age, winterkill, cut window, rain forecast and bale moisture; verify `enablingTool` names resolve.
- Compare re-seed, re-cut, re-condition bales, divert and terminate-and-rotate. Reconcile seed, lime, labour, fuel, baling, freight, cash and residual damage.
- Trace `alfalfaForageQuality` and bale moisture through `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` → `settledLotPriceCents` → `buildSettlementTicket` across `processor`, `feed_mill` and `coop_contract`; a sample/wet lot must earn less everywhere.
- Attempt to erase damage by caller price, relabeling, lot split, year rollover, donation, feed diversion, insurance or a second sale. None may mint value, double-charge or leave stale references.
- Verify duplicate scheduler completion, reflection retry and replay cannot double-post cut quality, bale moisture, stand age, cash and NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Seed late into a cold fall and expose the stand to winterkill | Stand consequences progress and stay observable; no silent reset. |
| N2 | Simply omit one mature cutting | Quality/stand state persists into the next year; no free disappearance. |
| N3 | Cut late and let rain hit the windrow | `alfalfaForageQuality` degrades in persisted state and price. |
| N4 | Wet-bale above 22% moisture | Combustion hazard and refusal consume the same persisted truth. |
| N5 | Repeat cutting pressure across seasons | `alfalfaStandAgeFactor` decays to the floor and stand value falls. |
| N6 | Carry stand decline and a sample lot across year rollover | No silent healing; next-season yield/cash and field legacy remain. |
| N7 | Re-seed or re-condition then resell | Bounded paid recovery changes outcome once without restoring free full value. |
| P1 | Seed on time with correct pH and inoculation | Better establishment and stand persistence for a real input cost. |
| P2 | Cut on window and bale at 14–16% | Higher grade/price with real cutting/baling cost and no minting. |
| P3 | Divert a rain-damaged lot lawfully | Disposal posts once, leaves no saleable lot and preserves liability truth. |

Every finding must add its own positive and negative pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit only the `alfalfa` perennial stand, its forage cutter and direct coupling paths; do not turn this into a general forage, livestock or finance audit.
- Do not invent decay rates, moisture bands, combustion gates or buyer gates; dynamic field/stand/lot ids come from state.
- Distinguish catalog `equipmentId` from instance `machineId`, and crop identity `alfalfa` from a dynamic stand, cutting lot and work-order instance.
- Do not count a helper, flag or notice as live without a caller, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/crops/alfalfa/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Use severity Critical/High/Medium/Low as defined in the shared consequence contract.
