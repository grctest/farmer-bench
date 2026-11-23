# Findings and fixes — stone-bruise-rock-ingestion farmer

Severity-ranked findings from a source-verified audit of the stone/rock root-crop sales loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, along with dispatcher routes, harvest work-order creation, settlement into cash/NAV/buyer standing, and the simulation systems. One fixed-seed probe was attempted once and failed, so runtime claims rest on source plus the committed `docs/reference/scripted-year-baseline.json`. No live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | No production `stoneLoad` source and no `stone_pick` tool: both live stone/rock helpers fire on a permanently empty input. | 1, 2, 4, 6, 7 |
| F-02 | **Critical** | Rock trap is unreachable: `rockTrapEngaged`/`rockTrap.engaged` have no writer or schema key, so the mitigation branch can never fire. | 4, 6, 7 |
| F-03 | **High** | Rock downtime is notice-only: `downtimeDays` is written to a lot report and read by nobody; no work order is blocked. | 5, 8 |
| F-04 | **High** | Rock damage bypasses the repair system, posts a hardcoded amount behind a stochastic roll, and is gated to two crops. | 4 |
| F-05 | Medium-High | Dockage has no lot line item and is double-applied to book value (price × docked quantity) while cash docks once. | 2, 3, 8 |
| F-06 | Medium | Market-price floor can erase the per-unit dockage on a non-discount grade, leaving only quantity to lower cash. | 3, 8 |
| F-07 | Medium | Published grading-factor family and `evaluateEnvironmentalLenses` are dead/test-only; NAV counterfactual is static, not a sale. | 6, 7, 8 |
| F-08 | Medium | No stone load, rock-risk zone, machine condition/trap, stone alert or opportunity in the observation surface. | 1, 5, 8 |
| F-09 | Low | Validity/agent-readiness docs drift from the committed baseline (now profitable on all seeds). | 8 |
| F-10 | Info | Fixed-seed dispatcher probe unavailable (shared-mount EIO; observed canonical-JSON error). | 7, 8 |
| F-11 | Info (works) | Both named helpers are wired; caller prices rejected; cash/NAV/buyer-standing paths and the 1460-tick clock are live. | all |

---

## F-01 — Critical — no production stone-load source and no picker tool

- **Evidence:** `initialStoneLoadForTexture` (`src/farmbench/engine/soil-grading.ts:147-159`) is imported only by `tests/unit/engine/w2-soil-water-nutrient-physics.test.ts:34,286`. No farm/field initializer writes `stoneLoad` (optional field at `state/field-state.ts:133`; invariant `invariants-foundation.ts:57-61`). The only production writes are reductions by the picker (`crop-operations.ts:1182-1206`), the zone commit (`scheduler/zone-commit.ts:154-162`), and direct state writes in `runner/lifecycle-drivers.ts:655,741`. No work-order tool creates `stone_pick`: creation tools are `plant_field`/`spray_field`/`irrigate_field`/`fertilise_field`/`harvest_field`/`start_work_order` (`tools/registry/field-work.ts:149-432`, `tools/registry/scheduler.ts`), and `hire_contractor` validates only 9 services without `stone_pick` (`tools/registry/machinery.ts:56-66,871-887`). [[lat.md/enterprise-economics#Varieties and soil grading]]
- **Effect:** on a tool-driven farm `field.stoneLoad` is always `undefined`, so `stoneBruiseDockagePct` returns 0 and `rockIngestionOutcome` sees `rockPresent = false`. The persona's entire edge is dormant; dockage and damage can only be demonstrated by scripted drivers that mutate state directly.
- **Fix:** call `initialStoneLoadForTexture(field.soil.texture, seededDraw)` in the field/farm creation seam on a dedicated RNG stream ([[lat.md/simulation#Determinism]]); register a `stone_pick` work-order tool (or validated `perform_field_work` operation) that writes `stoneLoad`; assert in a seeded test that seed 1 opens with a stony root-crop field and that picking reduces it.

## F-02 — Critical — rock trap unreachable

- **Evidence:** `rockTrapEngaged` is typed on `WorkOrderEffectData` (`scheduler/work-orders.ts:133`) and validated (`state/invariants-foundation.ts:792-793`), and `RockTrapState` is on machines (`state/land-state.ts:61`, invariant at `invariants-foundation.ts:268,352-359`). But `createHarvestWorkOrder` builds `effectData` with header/combine settings only (`tools/registry-work-order-harvest.ts:199-209,344`), `grep` finds no `rockTrap` writer under `src/farmbench/tools/**`, and `input-schema-fallbacks.json` has no `rockTrap*` key. The only live caller reads it: `crop-completion.ts:970-974`.
- **Effect:** `trapEngaged` is permanently false; the documented mitigation ("the picker pass (not the roller) prevents it", `crop-completion.ts:891-892`) cannot be achieved by an agent, so untrapped damage is unavoidable.
- **Fix:** add `configure_machine action='set_rock_trap' {machineId, engaged}` (write `machine.rockTrap.engaged`) and a `rockTrapEngaged` argument on `harvest_field` stamped into `effectData`; add the fallback-schema keys; price the engagement (parts/labour) so it is a real trade-off. [[lat.md/tool-domains#Schema fallbacks]]

## F-03 — High — rock downtime is notice-only

- **Evidence:** `rockOutcome.downtimeDays` appears exactly twice across `src/` and `tests/`: the `HarvestReport` type (`harvest.ts:38`) and the write to `harvestReport.rockIngestionDowntimeDays` (`crop-completion.ts:1129-1131`). Work-order blocking is driven by `machineGrounded` (`machinery.ts:233`), `outOfService` and `machineDelivered` (`tools/registry-work-order-activation.ts:118`, `scheduler/capacity.ts:66`, `scheduler/index.ts:876`, `runner/scripted.ts:229,268,288`) — none consults it. No `TickSystem` advances a rock-downtime counter (`tick.ts#CANONICAL_SYSTEM_ORDER`).
- **Effect:** the persona's "downtime blocks work" assumption is false: a 2-day value is stored but no field-work day is consumed and no order is blocked, even when the cash roll fails.
- **Fix:** set a bounded grounded-until date on the machine using `rockTrap.lastDamageYearIndex/lastDamageDay` (`state/land-state.ts:61`) and have `machineGrounded` honour it; derive the length from `repairDowntimeDays` (`machinery.ts:386`); surface a `rockIngestion` alert with `enablingTool: 'configure_machine'` in `buildObservation` (`observe.ts:936-973`). [[lat.md/simulation#Tick ordering]]

## F-04 — High — damage bypasses the repair system and is mispriced/gated

- **Evidence:** `rockIngestionOutcome` declares `damageCostCents = 25_000` (`harvest.ts:261-289`), but `crop-completion.ts:1218` uses it only as `> 0`; the posted amount is `8_500 × max(1, stoneLoad)` behind a seeded `stones.damage` roll against `stoneDamageProbability` (`soil-grading.ts:185-188`, `crop-completion.ts:1219-1247`). No call to `repairMachine` (`machinery.ts:108`), `repairQuoteCents` (`:417`), `repairDowntimeDays` (`:386`) or `machineGrounded` (`:233`) in this path. Damage requires `STONE_SENSITIVE_CROPS.has(crop.id)` (`crop-completion.ts:1218`).
- **Effect:** the published constant does not match settlement, machine condition never degrades, and a stony non-root crop or lucky roll yields no bill — so an agent cannot budget or audit rock damage.
- **Fix:** post the engine-derived `repairQuoteCents` (or `rockOutcome.damageCostCents`) as the real ledger amount; call `repairMachine`/`applyMachineWear` and route delay through `repairDowntimeDays`; drop the crop gate for physical damage and include the seeded outcome in the harvest result. [[lat.md/machinery-labor#Machinery wear]]

## F-05 — Medium-High — dockage not reconciled and double-applied to book value

- **Evidence:** `stoneDockage` enters `settledValueFactor` (`crop-completion.ts:1067-1075`) and `harvestedQuantity` (`:1081-1085`); `harvestToInventory` computes `valueCents = quantity × valueCentsPerUnit` (`harvest.ts:333-377`), so book value carries a squared haircut. Neither `HarvestLotInput`/`InventoryLot` (`harvest.ts:13,50`) nor `harvestReport` (`crop-completion.ts:1105-1154`) has a `stoneDockage` field; `sell_spot` result data carries no dockage line item (`markets.ts:518-560`).
- **Effect:** NAV shows a larger stone loss than cash realizes, and the agent cannot attribute a lower payout to stone, defeating a settlement audit.
- **Fix:** persist `stoneLoad`/`stoneDockage` on the lot and echo `stoneDockageCents` in harvest and sale results; apply the dockage once (price or quantity, not both) and add a test that `lot.valueCents` equals market × quantity × `(1 − dockage)` within rounding.

## F-06 — Medium — market floor can erase the per-unit dock

- **Evidence:** `settledLotPriceCents` sets `premiumSignalled` true when `explicitGrade && !discountGrade` (`market-sale-paths.ts:162-169`), which holds for a docked but `'US No. 1'` (0% discount) root-crop lot; the final price is `Math.max(dockedLotValue, gradeAdjustedMarketPrice)` (`:170-178`). Grade rates are in `GRADE_DISCOUNTS` (`:22-37`). [[lat.md/enterprise-economics#Chains and sale paths]]
- **Effect:** whenever the live market quote exceeds the docked lot value, the per-unit bruise dock is neutralised; only the smaller lot quantity lowers cash, so the persona's price-dock assumption is unreliable.
- **Fix:** require a positive premium signal (`settledValueFactor > 1`, `qualityIndex > 1`, or explicit per-unit above market) rather than a non-discount grade alone; add a seeded test that a stony root-crop lot sells for strictly less per-unit cash than a clean one.

## F-07 — Medium — secondary grading helpers and NAV lens are dead

- **Evidence:** `compactionYieldFactor` (`soil-grading.ts:125-130`), `stoneQualityFactor` (`:162-170`), `limeStalenessYieldFactor` (`:270-272`) and `soilGradingQualityFactor` (`:288-296`) are referenced only by each other and by `tests/unit/engine/w2-soil-water-nutrient-physics.test.ts:33-37,285-309`. `evaluateEnvironmentalLenses` (`runner/lifecycle-drivers.ts:718-723`) has no caller in `src/` or `tests/`; `environmentalLensCounterfactual` (`:698-714`) computes `computeNav` on transformed states only, never a sale. [[lat.md/validity#Calibration and performance]]
- **Effect:** the published single grading curve is not what settles; the only stone "counterfactual" proves a static field haircut, not a cash difference from dockage/repair.
- **Fix:** route `soilGradingQualityFactor` into `applyCropWorkOrderCompletion`'s `settledValueFactor` (or delete dead members); wire `evaluateEnvironmentalLenses` into a driver/validity band and make the lens harvest-and-sell rather than static NAV.

## F-08 — Medium — no stone/rock observation, alert or opportunity

- **Evidence:** `FieldObservation` (`observe.ts:172-190`) and `buildObservation` (`:672-699`) expose no `stoneLoad`/rock zone/machine condition; `get_field_status` (`tools/registry/observability.ts#observabilityToolEntries`) has no `stone`/`rock` token. The alert list (`:936-973`) and `profit-opportunities.ts` contain no stone/rock entry. `get_machinery_status` reports condition/`grounded` but not the trap (`machinery.ts:148-205`). [[lat.md/tool-catalog#Observation and memory]]
- **Effect:** the agent cannot perceive the risk, verify the mitigation, or discover the enabling tools; stone value flow is not observable before sale.
- **Fix:** add `stoneLoad`, `stoneRiskBand`, `rockTrapEngaged`, `machineConditionPct` to `FieldObservation` and the field map; add `stoneAlerts()`/`stoneOpportunity()` with `enablingTool: 'stone_pick'`/`configure_machine`; expose trap state in `get_machinery_status`.

## F-09 — Low — docs drift from the committed baseline

- **Evidence:** `lat.md/validity-evidence.md:11` says the scripted year "is profitable on one of the three seeds"; `lat.md/agent-readiness.md:15,27` say all seeds lose ~$50k with no profitability floor. The committed `docs/reference/scripted-year-baseline.json:14-44` records seeds 1/2/3 all `profitable: true` (+$4,359.67 / +$15,210.78 / +$18,603.25) with one harvested lot, and `scripts/check-reference-year.ts` verifies NAVs/profit/lots without enforcing a floor. [[lat.md/validity-evidence#Baselines]]
- **Effect:** an agent reading docs rather than the artifact will misprice the clean-year baseline and may attribute an expected loss to its stone strategy.
- **Fix:** refresh those doc paragraphs to match the committed artifact and the "no floor pending external fixed-cost/yield calibration" status; pin the artifact hash in the docs.

## F-10 — Info — fixed-seed dispatcher probe unavailable

- **Evidence:** the brief documents `EIO reading ".../src/farmbench/core/rng.ts"` and intermittent 9p `Input/output error` on this mount. The single attempt with the available binary (`/workspace/.tools/bun run farmbench run --driver scripted_farm_year --seed 1`) logged `{"message":"run started","tool":"scripted_farm_year"}`, then exited 1 with `Canonical JSON does not allow values of type undefined` (`src/farmbench/core/canonical.ts:91`). No result was fabricated.
- **Effect:** no runtime cash delta for stone vs clean was observed; all settlement claims here are source- and artifact-verified only.
- **Fix:** resolve the non-serialisable `undefined` in the run state/snapshot at `canonical.ts:91` (and the shared-mount EIO), then re-run the seed-1 probe and a stone-vs-clean counterfactual; record the observed cash/NAV/reputation deltas.

## F-11 — Info — verified working mechanics (no fix required)

- **Evidence:** `stoneBruiseDockagePct` (`soil-grading.ts:179-182`) has a live harvest caller and reduces lot value/quantity (`crop-completion.ts:893-895,1067-1085`); `rockIngestionOutcome` (`harvest.ts:278-289`) has a live caller that posts a real `repairs`/`cash` debit and refreshes cash (`crop-completion.ts:970-974,1218-1256`); `sell_spot` rejects caller `priceCents` (`markets.ts:185-194`) and prices through `settledLotPriceCents` (`market-sale-paths.ts:109-192`); `settle_elevator` ignores caller prices (`logistics.ts:619-627`); sale revenue moves buyer standing (`markets.ts:539-543`); computeNav sums lot values and applies a bounded stone haircut (`scoring.ts:275-282,330-332`); the 4-phase/1460-tick clock and dual-basis scoring are live (`clock.ts#PHASE_WINDOWS`, `scoring.ts#scoreFarmRun`). [[lat.md/simulation#Phase clock]]
- **Effect:** when a stony field *is* injected by the scripted drivers, dockage and rock cash are real and caller-supplied prices cannot mint money.
- **Fix:** none; preserve these paths while implementing F-01–F-08.

---

## Recommended fix order

1. **F-01, F-02** — create a production `stoneLoad` source plus a `stone_pick` tool and a rock-trap writer; without reachable inputs and mitigation, no other fix produces an agent-playable loop.
2. **F-03, F-04** — make rock damage use the repair system and make downtime actually block work, so "protecting the machine" has a real cost/benefit.
3. **F-05, F-06** — make dockage auditable and apply it once; stop the market floor from masking the per-unit dock so cash, book value and NAV agree.
4. **F-08, F-07** — expose stone/rock through observation/alerts/opportunities and either wire or delete the dead grading helpers and NAV lens.
5. **F-10, F-09** — resolve the probe failure and refresh stale validity/agent-readiness docs, then publish a tool-driven stone-vs-clean seed-1 cash artifact; verify a stone-aware agent beats a naive one on seed 1.
