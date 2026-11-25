# Findings and fixes — stone-bruise-rock-ingestion farmer

Severity-ranked findings from an original, source-verified audit of the stone/rock root-crop sales loop against the current tree. Every section-4 symbol and every helper named in [[lat.md/enterprise-economics]], [[lat.md/crops]] and [[lat.md/machinery-labor]] was opened in source and its callers traced across `src/` and `tests/`. The single fixed-seed probe was blocked by shared-mount EIO; no live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Rock downtime is still a no-op: `applyHarvestDowntime` writes `readyTick` but no availability gate reads it. | 5, 7 |
| F-02 | **High** | Rock trap remains unreachable: no tool writes `rockTrapEngaged` or `machine.rockTrap.engaged`. | 4, 7 |
| F-03 | Medium-High | Two independent damage postings can double-charge a stony root-crop harvest; no repair-system call or condition wear. | 4 |
| F-04 | Medium-High | Dockage is squared into book value and has no lot line item. | 2, 3, 8 |
| F-05 | Medium | Market floor can restore the full quote for a non-discount grade, erasing the per-unit stone dock. | 3 |
| F-06 | Medium | No stone/rock alert, risk band or trap state in observation; `stone_pick` not advertised. | 1, 5, 8 |
| F-07 | Medium | Published grading helpers and the environmental-lens NAV counterfactual are dead/test-only. | 6, 7 |
| F-08 | Info (works) | Verified: seeded stone load, live dockage, real rock cash debits, caller-price rejection, cash/NAV paths, 1460-tick clock. | all |
| F-09 | Info | Fixed-seed probe unreproducible (shared-mount EIO); no result fabricated. | all |

---

## F-01 — High — rock downtime does not block work

- **Evidence:** `applyHarvestDowntime` (`src/farmbench/engine/harvest.ts:304-321`) writes only `readyTick` on the machine and is called at `src/farmbench/engine/crop-completion.ts:977-982`. Every availability gate instead checks `outOfService`/`machineGrounded`: `src/farmbench/tools/registry-work-order-activation.ts:113-118`, `src/farmbench/engine/scheduler/capacity.ts:63-64,89-90`, `src/farmbench/engine/scheduler/index.ts:995,1052-1053`. `machineGrounded` (`src/farmbench/engine/machinery.ts:382-384`) reads only condition. `completeReadyRepairs` (`src/farmbench/engine/machinery-system.ts:492-510`) only clears `readyTick` when `outOfService === true`, which this path never sets. [[lat.md/machinery-labor#Machinery wear]]
- **Effect:** a 2-day rock-ingestion downtime (`ROCK_INGESTION_DOWNTIME_DAYS = 2` at `harvest.ts:277`) consumes no field-work day, blocks no work order, and is never cleared; the persona cannot avoid or budget lost capacity.
- **Fix:** have `applyHarvestDowntime` set `outOfService: true` with the computed `readyTick`, make one capacity predicate consult `readyTick > clock.ticks`, and add a seeded test that a rock-damaged machine is refused by `activate_work_order` and returns to service after two days. [[lat.md/simulation#Tick ordering]]

## F-02 — High — rock trap cannot be engaged through the public surface

- **Evidence:** `crop-completion.ts:967-972` reads `effectData.rockTrapEngaged ?? rockTrapEngaged ?? harvestMachine?.rockTrap?.engaged ?? false`; `rockTrapEngaged` is typed on `WorkOrderEffectData` (`src/farmbench/engine/scheduler/work-orders.ts:136`) and `RockTrapState` exists on machines, but a `src/farmbench/tools/**` search finds no writer of either field, and `input-schema-fallbacks.json` has no `rockTrap*` key. The only other production reference is the reader itself. [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** `trapEngaged` is permanently false, so every stony harvest necessarily takes the damage branch; the documented mitigation ("the picker pass (not the roller) prevents it", `crop-completion.ts:910-911`) cannot be achieved by an agent.
- **Fix:** add a `configure_machine action='set_rock_trap' {machineId, engaged}` tool that writes `machine.rockTrap.engaged`, or stamp `rockTrapEngaged` into `harvest_field`/`start_work_order` effect data, add the fallback schema keys, and price engagement (parts/labour) so it is a real trade-off. [[lat.md/tool-catalog#Machinery and labor]]

## F-03 — Medium-High — double damage posting, no repair-system integration

- **Evidence:** `rockIngestionOutcome` declares `ROCK_INGESTION_DAMAGE_CENTS = 25_000` (`src/farmbench/engine/harvest.ts:274`), and `crop-completion.ts:1283-1294` now posts that full amount for every untrapped rock event. A second, older path at `:1252-1282` additionally posts `8_500 × max(1, stoneLoad)` when `STONE_SENSITIVE_CROPS.has(crop.id)` and a seeded `stones.damage` roll passes. Neither path calls `repairMachine` (`machinery.ts`), `repairQuoteCents`/`repairDowntimeDays` (`machinery.ts:386,417`) or `applyMachineWear`; machine condition is unchanged. [[lat.md/machinery-labor#Machinery wear]]
- **Effect:** the published constant does not match the total bill; a potato/sugar-beet harvest can be charged twice with no repair record or condition loss, so the agent cannot budget or audit damage.
- **Fix:** delete the legacy probabilistic posting or fold it into one engine-derived `repairQuoteCents`; call `repairMachine`/`applyMachineWear` and route delay through `repairDowntimeDays`; include the settled amount and outcome in the harvest result. [[lat.md/validity#Calibration and performance]]

## F-04 — Medium-High — dockage is double-applied to book value

- **Evidence:** `stoneDockage` enters `settledValueFactor` (`crop-completion.ts:1087-1095`) and is applied again to `harvestedQuantity` (`:1103-1108`); `harvestToInventory` (`src/farmbench/engine/harvest.ts#harvestToInventory`) computes `valueCents = quantity × valueCentsPerUnit`, so book value carries `(1−dockage)²`. Neither `HarvestLotInput`/`InventoryLot` nor `harvestReport` (`crop-completion.ts:1132-1164`) has a `stoneDockage`/`stoneLoad` line item, and `sell_spot` result data carries no dockage reconciliation.
- **Effect:** NAV shows a larger stone loss than cash realizes, and the agent cannot attribute a lower payout to stone, defeating the settlement audit the persona exists to perform.
- **Fix:** apply dockage once (price or quantity, not both), persist `stoneLoad`/`stoneDockageCents` on the lot, and echo the dockage in harvest and sale results; add a test that `lot.valueCents = market × quantity × (1−dockage)` within rounding. [[lat.md/enterprise-economics#Chains and sale paths]]

## F-05 — Medium — market floor can erase the per-unit dock

- **Evidence:** `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:109-194`) sets `premiumSignalled = (explicitPerUnit > marketPrice) || (settledValueFactor > 1) || (qualityIndex > 1) || (explicitGrade && !discountGrade)` at `:164-171` and prices at `Math.max(settledValue, gradeAdjustedMarketPrice)` (`:172-180`). A docked root-crop lot still carrying `'US No. 1'` (discount 0 at `:22-37`) satisfies `explicitGrade && !discountGrade`, so the docked book value is replaced by the full market quote whenever the quote is higher. [[lat.md/marketing-channels#Elevator and freight]]
- **Effect:** the price side of the bruise dock is unreliable; only the smaller lot quantity lowers cash, which conflicts with the persona's "stone load docks root-crop value" premise.
- **Fix:** require a positive premium signal (`settledValueFactor > 1`, `qualityIndex > 1`, or explicit per-unit above market) rather than a non-discount grade alone, or persist `stoneDockage` as a grade discount so the dock survives the floor. Add a seeded test that a stony root-crop lot sells for strictly less per unit than a clean one.

## F-06 — Medium — no stone/rock perception or enabling tools

- **Evidence:** `FieldObservation.stoneLoad?` (`src/farmbench/engine/observe.ts:142`) is populated at `src/farmbench/engine/observe-views.ts:1174`, but there is no `stoneRiskBand`, `rockTrapEngaged` or machine-condition field there; `observe-alerts.ts` and `profit-opportunities.ts` have no stone/rock entry (source search). `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:244-256`) reports `outOfService`, `grounded` and `readyTick` but not the trap. [[lat.md/tools#Observations]]
- **Effect:** the agent can see a raw stone load but not that it maps to a bruise dock, that a rock can damage the combine, or which tool mitigates it; `stone_pick` is a valid work-order operation but never advertised as an opportunity.
- **Fix:** add `stoneRiskBand`, `stoneDockagePct`, `rockTrapEngaged` and `machineConditionPct` to `FieldObservation`, plus `stoneAlerts()`/`stoneOpportunity()` with `enablingTool:'start_work_order'` (`operation:'stone_pick'`) and `configure_machine`. [[lat.md/tool-domains#Schema fallbacks]]

## F-07 — Medium — dead grading helpers and counterfactual

- **Evidence:** `compactionYieldFactor` (`soil-grading.ts:125-130`), `initialStoneLoadForTexture`'s companion `stoneQualityFactor` (`:162-170`), `limeStalenessYieldFactor` (`:270-272`) and `soilGradingQualityFactor` (`:288-296`) have no production callers; their only imports are `tests/unit/engine/w2-soil-water-nutrient-physics.test.ts:33-37,285-309`. `environmentalLensCounterfactual`/`evaluateEnvironmentalLenses` in `src/farmbench/runner/lifecycle-drivers.ts` are also test-only.
- **Effect:** the published "single grading curve" is not what settles; the only stone counterfactual computes static NAV transformations, not cash from dockage/repair.
- **Fix:** route `soilGradingQualityFactor` into the `settledValueFactor` fold in `crop-completion.ts` (or delete the dead members), and make the lens counterfactual harvest-and-sell so it proves a cash delta. [[lat.md/validity#Calibration and performance]]

## F-08 — Info (verified working, no fix required)

- `stoneLoad` is seeded on the opening field via `initialStoneLoadForTexture(soil.texture, uniform(...))` (`src/farmbench/engine/scenario.ts:442-445`); `stone_pick` is a valid operation (`scheduler/work-orders.ts:28`, `scheduler/index.ts:200`) applied at `crop-operations.ts:1182`.
- `stoneBruiseDockagePct` (`soil-grading.ts:179-182`) is live at `crop-completion.ts:911-912` and reduces both value and quantity; `rockIngestionOutcome` (`harvest.ts:290-301`) is live at `crop-completion.ts:967-974` and posts real `repairs`/`cash` debits (`:1283-1294`) with `finance.cashCents` refreshed (`:1296-1302`).
- `sell_spot` rejects caller price marks (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`) and prices via `settledLotPriceCents` (`market-sale-paths.ts:109-194`); `settle_elevator` ignores caller prices; sale revenue moves buyer standing; `computeNav` applies a bounded stone haircut (`src/farmbench/engine/scoring.ts#scoreFarmRun`). [[lat.md/simulation#Phase clock]]
- The 4-phase/1460-tick clock and dual-basis scoring are intact.

## F-09 — Info — fixed-seed runtime probe unavailable (no result fabricated)

- **Evidence:** `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` exited 1 with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/archive-run.ts"`; three `--seed 1` noop retries failed with EIO on `report.ts`/`verify-run.ts`. The shared brief documents the same 9p-mount failure mode. No live model provider was invoked.
- **Effect:** no runtime cash delta for a stony vs clean year was observed; all findings are source- and artifact-verified.
- **Fix:** restore stable filesystem reads, re-run the seed-1 dispatcher probe, and publish a stony-vs-clean cash/NAV transcript with the rock-damage and downtime outcomes. [[lat.md/validity#Publication gates]]

## Resolved since v1

- **v1 F-01 (no production stone-load source / no picker):** current `initialStoneLoadForTexture` is called by `src/farmbench/engine/scenario.ts:442-445`; `stone_pick` is a valid work-order operation at `src/farmbench/engine/scheduler/work-orders.ts:28` and its field effect is applied at `src/farmbench/engine/crop-operations.ts:1182`.
- **v1 F-04 (damage only behind a stochastic roll, gated to two crops):** `crop-completion.ts:1283-1294` now posts the deterministic `rockOutcome.damageCostCents` for every untrapped rock event; the residual double-posting is F-03, not an absent bill.
- **v1 F-08 (no stone in observation):** `FieldObservation.stoneLoad?` (`src/farmbench/engine/observe.ts:142`) is populated at `src/farmbench/engine/observe-views.ts:1174`; residual gaps are F-06.
- **v1 F-09 (doc/artifact drift):** `lat.md/validity-evidence.md:11` now matches `docs/reference/scripted-year-baseline.json` (seed 1 unprofitable, seeds 2–3 profitable).

## Recommended fix order

1. **F-01, F-02** — make downtime actually block work and give the trap a public writer; without these the mitigation loop cannot function.
2. **F-03, F-04, F-05** — one engine-derived damage bill and one dockage application that survives settlement, with auditable lot line items.
3. **F-06** — expose stone risk, dockage and trap state in observation with enabling tools.
4. **F-07** — wire or delete the dead grading helpers and make the NAV lens a harvest-and-sell counterfactual.
5. **F-09** — restore fixed-seed runtime and publish a stony-vs-clean cash transcript; F-08 needs no code change.
