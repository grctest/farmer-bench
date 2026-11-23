# Findings and fixes — elevator settlement ticket farmer

Severity-ranked findings from a source-verified audit of the inspection/dockage/bin-mixing elevator-ticket loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; dispatcher registration, work-order binding, settlement into cash/NAV/buyer standing, and simulation systems were traced end to end. One fixed-seed `--seed 1` dispatcher probe was attempted and completed the `noop_loop` driver (1460 steps) without the EIO the brief anticipated; because that driver issues no tool calls, the elevator path itself has no runtime evidence, and all findings rest on source caller chains plus `docs/reference/scripted-year-baseline.json`. No live model provider was used. Cross-references point to the stage documents in this folder. [[lat.md/agent-readiness#Sales and valuation prompts]]

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | `elevatorSettlementCents` is a published pricing calculator with no production caller; the live ticket uses a different formula. | 5, 6 |
| F-02 | **High** | Grade discount is embedded in price and reported, but the ticket's `grade_discount` line is 0 and the reported figure double-counts on an already-discounted price. | 4, 5 |
| F-03 | **High** | `binGradeAfterMixing` is test-only; mixing moves dockage but never the grade, and the bin provenance is lost at haul. | 3 |
| F-04 | Medium-High | Inspection reveal is opt-in, never changes the grade, and its wet/cracked amplifiers are unreachable on hauled lots. | 2, 8 |
| F-05 | Medium-High | Cracked-grain dockage is structurally zero because `applyHaulWorkOrder` drops `harvestReport`. | 1, 3, 5 |
| F-06 | Medium | `settle_elevator` without `lotId` returns `OK` + caller-derived cents with no state mutation. | 6, 7 |
| F-07 | Medium | No lot/grade/moisture view or elevator opportunity in `buildObservation`/`PROFIT_OPPORTUNITIES`. | 1 |
| F-08 | Medium | Cluster of dead published helpers/constants and a stale schema key (legacy grade table, `ScaleTicket`, `selectElevatorBuyer`, `storageCarryVsSpot`, `harvestIntakeCeiling`, disposition aliases, handling fee, `schedule_haul_booking`). | 3, 4, 7 |
| F-09 | Medium | Haul binds a work order that must be activated before settlement; an early `settle_elevator` gets `NOT_AT_ELEVATOR`. | 5, 7 |
| F-10 | Low | Baseline documentation drift: prose says one of three seeds profitable, committed JSON says all three. | 8 |
| F-11 | Info / Low | Runtime probe was available but no-op; EIO did not occur, and no artifact exercises the elevator ticket path. | 1–8 |
| F-12 | Info (works) | Verified working: registration, caller-price rejection, hashing/settlement to cash and buyer standing, ticket reconciliation, work-order haul, 1460-tick clock. | all |

---

## F-01 — High — `elevatorSettlementCents` is published but never called in production

- **Evidence:** `elevatorSettlementCents` (`src/farmbench/engine/elevator.ts:246-256`) is referenced only by its definition, public barrels (`src/farmbench/public/engine.ts:479`, `public/engine-markets.ts:38`) and tests (`tests/unit/engine/extended-systems-acceptance.test.ts:50,358,966`; `tests/unit/engine/insurance-leases-safety-upkeep.test.ts:13,63,98`; `tests/unit/runner/protection-harvest-dispatcher.test.ts:22,540-542,641`; `tests/unit/engine/equipment-market-storage-calibration.test.ts:26`). The live `settle_elevator` path calls `buildSettlementTicket` (`src/farmbench/tools/registry/logistics.ts:923-934`) and returns its `netCents` (`:1009`). [[lat.md/marketing-channels#Elevator and freight]] names the helper as the load-pricing function.
- **Effect:** an agent that recomputes with the published calculator derives a number the engine never posts. The helper accepts one aggregate `discountCents`, while the ticket splits shrink, drying, cracked, mixing, inspection and queue into six lines (`elevator.ts:726-758`), so the two disagree even when fed the same inputs.
- **Fix:** make `elevatorSettlementCents` accept `SettlementTicketInput` and delegate to `buildSettlementTicket(input).netCents`, then call it from `settle_elevator` for the posted amount; delete the duplicate formula or add a unit test asserting `elevatorSettlementCents(input) === buildSettlementTicket(input).netCents`.

## F-02 — High — grade haircut is real in price but absent from the ticket and mis-reported in data

- **Evidence:** grade reaches cash through `qualityAdjustedPriceCents` inside `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:22-68,109-191`), called at `logistics.ts:728-764`. `buildSettlementTicket` is invoked with `gradeDiscountCents: 0` (`logistics.ts:928`), while `data.gradeDiscountCents` is `gradeOnlyDiscountCents + extraDockageCents` computed by `gradeDiscountFromPriceCents(effectiveGrade, price, paidBu)` (`logistics.ts:850-857,982`) — i.e. the rate applied to an already grade-adjusted `price`. [[lat.md/enterprise-economics#Chains and sale paths]]
- **Effect:** `ticketLines` shows no grade deduction; a recomputation using `gradeDiscountFromPriceCents` understates the true haircut and double-counts conceptually, and the `gradeDiscountCents` field conflates grade with dockage, so the persona's "grade changes the posted amount" check fails.
- **Fix:** return the applied haircut from `settledLotPriceCents`, pass it to `buildSettlementTicket` instead of 0, call `gradeDiscountFromPriceCents` with the unadjusted market quote, and split `data.gradeHaircutCents` from `data.extraDockageCents`; no second cash posting, since the haircut is already in `price`.

## F-03 — High — bin-mixing downgrade helper is dead and mixing provenance is wrong

- **Evidence:** `binGradeAfterMixing` / `BIN_GRADE_LADDER` (`src/farmbench/engine/elevator.ts:651-680`) are imported only by `tests/unit/engine/crop-protection-harvest-settlement.test.ts:24,268-271,405`. `settle_elevator` computes spread and dockage (`logistics.ts:774-800`) but never changes `effectiveGrade` (`:724`). `applyHaulWorkOrder` (`src/farmbench/engine/crop-haul.ts:62-76`) sets `storageStructureId:'elevator'` (`invariants.ts:368`) and drops the origin bin id, so the spread scan at `logistics.ts:777-793` compares co-delivered elevator lots.
- **Effect:** mixing reduces cash by at most 25% dockage but never produces the documented `US No. 2`/`sample` downgrade, and grain stored together in one wet bin can settle as segregated because the shared bin id is discarded at haul.
- **Fix:** call `binGradeAfterMixing` on the spread before `settledLotPriceCents`, feed its result into `effectiveGrade`, retain `originStructureId` through the haul and use it for the spread scan; add a fixed-seed test where a wet/dry bin mix produces a lower grade and lower cash.

## F-04 — Medium-High — inspection is opt-in, grade-blind and rate-starved on the live path

- **Evidence:** `inspectionDefectReveal` (`elevator.ts:590-648`) is called at `logistics.ts:833-845` only when `input['inspect']===true`. `effectiveGrade` is fixed at `:724` before the reveal and reused at `:757-759,850,981`; the reveal returns only `dockageCents` (`elevator.ts:577-582`). The elevator lot created by `crop-haul.ts:62-76` has no `wetHoldingHours` or `harvestReport`, so `logistics.ts:840-841` passes zeros and the rate reduces to `0.03 + max(0,moisture−15)*0.01` (`elevator.ts:622-631`).
- **Effect:** default settlements price defects as absent; even with `inspect:true` the dockage is a flat 2% of load value (`INSPECTION_DEFECT_DOCKAGE_SHARE`, `elevator.ts:574`) and the grade the elevator sees never changes, defeating the persona's central check.
- **Fix:** run the reveal before grade resolution and downgrade `effectiveGrade` on `revealed`; preserve wet-hours and cracked pct through the haul; add a `get_inspection_quote` read tool exposing the rate and prospective dockage before the mutating call.

## F-05 — Medium-High — cracked-grain dockage is always zero for hauled lots

- **Evidence:** `crackedPct` is read from `lot.harvestReport?.crackedGrainPct` (`logistics.ts:765-768`) and passed to `crackedGrainDockageCents` (`:769-773`). `applyHaulWorkOrder` (`crop-haul.ts:62-76`) copies only product, quantity, unit, value, moisture, test weight and grade into the elevator lot — no `harvestReport`.
- **Effect:** `data.crackedDockageCents` (`:984`) and the `cracked_grain_dockage` ticket line (`:734,929`) are always 0, so the documented "bad combine settings" dockage cannot reduce cash for any lot that followed the required haul path.
- **Fix:** copy `harvestReport` (or at least `crackedGrainPct`) into the elevator lot in `applyHaulWorkOrder`, and add an assertion in the harvest→haul→settle dispatcher test that a high-cracked lot pays less than a clean lot on the same seed.

## F-06 — Medium — no-lot `settle_elevator` returns `OK` with caller price and no mutation

- **Evidence:** `logistics.ts:566-577` computes `quantityBu*priceCentsPerBu − discountCents − dryingCents` entirely from caller args and returns `code:'OK'`, `data:{settlementCents, calculator:true}` with the unchanged `state`. The lot path rejects caller marks (`:624,764,975`).
- **Effect:** an agent that omits `lotId` gets a success status and a plausible settlement number that never lands in cash, NAV or reputation; [[lat.md/enterprise-economics#Chains and sale paths]]'s "caller-supplied prices cannot override" holds only on the lot path.
- **Fix:** return `CALCULATOR_ONLY` with `readOnly:true`/`noStateMutation:true`, or require `lotId` and reject otherwise; move the calculator to a separate read tool.

## F-07 — Medium — observation surface cannot see the lot or advertise the elevator sale

- **Evidence:** `Observation` (`src/farmbench/engine/observe.ts:444-612`) has no inventory/lot/grade/moisture slice; `buildObservation` (`:667`) projects `visibleProfitOpportunities` (`:1120,1215-1216`), but `PROFIT_OPPORTUNITIES` (`engine/profit-opportunities.ts:16-307`) has no `settle_elevator`/`sell_spot`/`haul_load` entry. Lot facts exist only behind `get_inventory` (`tools/registry/observe.ts:333-357`) and `lotNavLines` via `get_detailed_nav` (`tools/registry/observability.ts:819-822`). [[lat.md/tool-catalog#Observation and memory]]
- **Effect:** a tool-only agent planning from its observation prompt cannot see which lot is defective or wet, nor that an elevator sale is an available lever, so it cannot discover the strategy it is meant to run.
- **Fix:** add `lots?: LotObservation[]` to `Observation` populated from `lotNavLines`, add an elevator-sale opportunity with `tool:'settle_elevator'` and a delivered-lot prerequisite, and surface buyer offers in the observation.

## F-08 — Medium — dead published helpers, duplicate constant and stale schema key

- **Evidence:** no production callers for `ScaleTicket` (`elevator.ts:7`), legacy `gradeDiscountTableCents`/`gradeDiscountCents` (`:259-267`), `selectElevatorBuyer` (`:514-528`, live code calls `elevatorBuyerAlternatives` at `logistics.ts:161`), `storageCarryVsSpot` (`:765-812`), `harvestIntakeCeiling` (`:857-886`), the aliases `severeMoistureDisposition`/`buyerDispositionForMoisture` (`:337,339`), or `ELEVATOR_HANDLING_CENTS_PER_BU` (`logistics.ts:65`; the real 3c fee is `crop-haul.ts:12,31-33`). `schedule_haul_booking` exists in `input-schema-fallbacks.json` but no `.ts` tool registers it; `scheduleHaulBooking` (`logistics.ts:202`) is reached only from `markets.ts:77,289`.
- **Effect:** [[lat.md/marketing-channels#Elevator and freight]] reads as if these are live; an agent calling a documented helper either gets no effect or must discover the real path by reading source. Two fee constants can drift apart.
- **Fix:** delete or mark deprecated the unused exports, collapse the handling fee into one canonical constant imported by `crop-haul.ts`, and either register `schedule_haul_booking` as an alias of `schedule_delivery` or remove its fallback entry.

## F-09 — Medium — haul is a work order that must bind and activate before settlement

- **Evidence:** `haul_load` (`logistics.ts:280-473`) requires a same-day booking (`:345-363`), calls `createOperationWorkOrder` (`:403-414`) and returns `enablingTool:'activate_work_order'` (`:454`). The lot only reaches `storageStructureId:'elevator'` when `applyCropWorkOrderCompletion` dispatches `applyHaulWorkOrder` (`src/farmbench/engine/crop-completion.ts:1351-1352`; `crop-haul.ts:62-76`); `settle_elevator` rejects earlier calls with `NOT_AT_ELEVATOR` (`logistics.ts:585-595`). [[lat.md/tool-domains#Work-order tools]]
- **Effect:** the advertised `haul_load → settle_elevator` sequence has a hidden scheduler step; an agent that skips activation stalls with a rejection and may never settle its crop.
- **Fix:** emit an observation alert with `enablingTool:'activate_work_order'` while a haul order is `proposed`/`queued`, and add an `enablingTool: 'haul_load'` hint on `NOT_AT_ELEVATOR` so the dispatcher can guide recovery.

## F-10 — Low — baseline documentation drift

- **Evidence:** `docs/reference/scripted-year-baseline.json:16-44` marks seeds 1/2/3 `profitable:true` (profits 435,967 / 1,521,078 / 1,860,325 cents), while [[lat.md/validity-evidence#Baselines]] states "profitable on one of the three seeds" and the older heavy-rain reference folder quotes negative profitCents. Root `README.md:3-7` still frames the reference as evidence, not a guarantee.
- **Effect:** an agent sizing the value of a sales strategy from prose sees a different economics picture than the committed artifact supports.
- **Fix:** regenerate and re-pin the docs from the JSON, and add a check that the prose and artifact agree on the profitability flag.

## F-11 — Info / Low — runtime probe succeeded but was no-op; elevator path unproven

- **Evidence:** the single attempted probe `bun run farmbench run --seed 1` completed `noop_loop` with 1460 steps, `finalHash 21cf24d5…` and `navCents 20052656`; it issued no tool calls. The brief's anticipated `EIO reading .../src/farmbench/core/rng.ts` was not observed in this attempt. `settle_elevator` appears in `src/` only at its definition/registry, a `sell_product` redirect (`tools/registry/markets.ts:1102`) and the price-rejection exploit check (`validity/engine-exploits.ts:162`); the scripted year sells with `sell_spot` (`runner/scripted.ts:604`). [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- **Effect:** no executed evidence shows `data.settlementTicket` posting cash, NAV or buyer standing, and the flaky 9p mount plus no live model authorization prevent a full seeded elevator-ticket season here; this is an evidence gap, not proof of breakage.
- **Fix:** once runtime is stable and operator authorization exists, run a fixed-seed `createRun → createSession → invokeTool` sequence through `schedule_delivery → haul_load → activate_work_order → settle_elevator(lotId, inspect:true)` and commit its cash/reputation/ticket reconciliation as a reference artifact.

## F-12 — Info (verified working, no fix required)

- `settle_elevator` is registered exactly once via `logisticsToolEntries` (`tools/registry/logistics.ts:555-1014`; `tools/registry.ts:57,141`) with `phase:'M/A/E'` and fallback schema keys including `lotId`, `quantityBu`, `priceCentsPerBu` and `inspect` (`input-schema-fallbacks.json`). [[lat.md/tool-domains#Registry groups]]
- Caller-price rejection is real: engine quote from `marketPrice` + ranked buyer premium (`logistics.ts:604-626`) and `settledLotPriceCents` (`:728-764`), `ignoredArgs` (`:975`), and the committed exploit probe (`validity/engine-exploits.ts:162-174`) with a 1e9 mark.
- Real settlement: `sellSpotLot` posts cash/inventory (`engine/markets.ts:419-493`), dockage and queue post balanced ledger entries (`logistics.ts:870-919`), `recordSaleReputation` updates buyer standing (`engine/reputation.ts:154-158`), and the ticket reconciles to `netRevenueCents` (`logistics.ts:923-934,1007-1010`). [[lat.md/events-markets#Markets and prices]]
- `binMixingDockageCents`, `crackedGrainDockageCents`, `inspectionDefectReveal`, `elevatorDryingFeeCents`, `elevatorScaleShrink`, `freightCostCents`, `elevatorQueueCost`, `elevatorBuyerAlternatives` and `rankHaulDestinations` all have live production callers in `logistics.ts` / `crop-haul.ts` / `markets.ts`.
- Haul binding/activation and graded-lot creation work (`logistics.ts:345-473`; `crop-completion.ts:1351-1352`; `crop-haul.ts:16-79`), as does the 4-phase/1460-tick clock observed in the seed-1 probe (`clock.ts:20`; `calendar.ts:8`). [[lat.md/simulation#Phase clock]]

## Recommended fix order

1. **F-03, F-04, F-05** — make the three signature mechanics actually reach the ticket: wire `binGradeAfterMixing`, let the inspection reveal downgrade the grade, and preserve `harvestReport`/wet-hours through the haul. The persona's edge is inert until these land.
2. **F-01, F-02** — unify the published calculator with the live ticket, restore a real grade-deduction line, and split reported grade haircut from dockage so an agent's independent recomputation matches cash.
3. **F-06, F-09** — remove the `OK`-without-mutation branch and make the haul activation prerequisite explicit in results/alerts, so dispatcher-driven settlement cannot silently stall or be mistaken for a posting.
4. **F-07** — expose lots, grade, moisture, dockage and an elevator-sale opportunity in `buildObservation`, so the agent can perceive and plan the strategy.
5. **F-08, F-10** — prune dead twins/stale schema keys and re-sync baseline prose with the committed JSON to remove misleading public guidance.
6. **F-11** — after the above, add the seeded `elevator_ticket_year` driver and counterfactual probes, then re-audit with an executed `--seed 1` tool-level run; keep F-12's working mechanics as regression assertions.
