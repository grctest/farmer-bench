# The elevator settlement ticket farmer — agentic readiness audit (v2)

This folder audits whether an agent playing **one narrow sales lens** — haul a graded lot, inspect it for defects, book delivery, call `settle_elevator` and independently recompute the ticket to prove defects, dockage and bin-mixing actually reduced cash — can run a full 365-day season through FarmBench's public tool surface. A displayed grade that does not change the posted amount is a finding. Every mechanic was re-derived from current source, not copied from v1.

## Scope and method

- Grounded in `README.md` and non-test `lat.md` docs, especially [[lat.md/events-markets#Markets and prices#Market report rhythm]], [[lat.md/enterprise-economics#Enterprise economics#Chains and sale paths]], [[lat.md/compliance-trade#Compliance and trade integrity#Compliance and trade integrity]], and [[lat.md/marketing-channels#Marketing channels#Elevator and freight]] (which now correctly labels `elevatorSettlementCents` and `scheduleHaulBooking` as legacy/advisory), plus [[lat.md/validity]], [[lat.md/validity-evidence#Validity evidence#Baselines]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog]], [[lat.md/tool-domains#Tool domains#Work-order tools]] and [[lat.md/simulation#Simulation core#Phase clock]].
- Every section-4 symbol was opened and callers traced across `src/` and `tests/`: `buildSettlementTicket`, `elevatorSettlementCents`, `inspectionDefectReveal`, `gradeDiscountFromPriceCents`, `settle_elevator`, `buildObservation` and the input-schema fallbacks. Dispatcher registration, work-order binding/activation, ticket-to-cash posting, buyer standing and the 1460-tick order were checked.
- One fixed-seed `--seed 1` probe was attempted three times and never completed (EIO on `cli/commands/report.ts`, `Script not found`, EIO on `cli/commands/smoke.ts`). No live model provider was invoked and no result was fabricated. Findings rest on source-verified caller chains plus `docs/reference/scripted-year-baseline.json`.

## Verdict

**Partially ready.** Most v1 signature defects are fixed in current source: the live `settle_elevator` path calls `inspectionDefectReveal` **before** grade resolution and downgrades via `BIN_GRADE_LADDER` (`tools/registry/logistics.ts:1029-1060`), calls `binGradeAfterMixing` (`:1049`), preserves `harvestReport` and `originStructureId` through haul (`engine/crop-haul.ts:76-91`) so cracked-grain dockage is real (`:1019-1022,1103-1107`), prices through `settledLotPriceCents` with grade and buyer score (`:1064-1097`) and posts dockage/queue to cash (`:1181-1229`). The published `elevatorSettlementCents` now delegates to `buildSettlementTicket` (`engine/elevator.ts:264-271`). Remaining gaps: inspection is **opt-in** (`input.inspect === true`), `elevatorSettlementCents` still has no production caller, the no-lot calculator branch returns `OK` with a caller price and no mutation, and observation exposes no dockage/defect/elevator opportunity.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Saleable lots now show grade, moisture and mycotoxin risk, but no dockage, defect or elevator-sale opportunity. |
| 2. Inspection | [stage-2-inspection.md](stage-2-inspection.md) | `inspectionDefectReveal` now downgrades the grade and posts dockage, but only when the agent passes `inspect:true`. |
| 3. Bin mixing | [stage-3-bin-mixing.md](stage-3-bin-mixing.md) | `binGradeAfterMixing` is live and mixing dockage posts to cash; wet-grain provenance survives haul. |
| 4. Grade discount | [stage-4-grade-discount.md](stage-4-grade-discount.md) | Grade haircut is embedded in price and printed as a real ticket line from the raw quote, without double debit. |
| 5. Ticket build | [stage-5-ticket-build.md](stage-5-ticket-build.md) | `buildSettlementTicket` is built from the actual lot; `elevatorSettlementCents` agrees numerically but has no caller. |
| 6. Settlement cents | [stage-6-settlement-cents.md](stage-6-settlement-cents.md) | Ticket `netCents` reconciles to posted cash; the no-lot calculator path returns `OK` with no mutation. |
| 7. Tool wiring | [stage-7-tool-wiring.md](stage-7-tool-wiring.md) | `settle_elevator` is registered and caller prices are ignored; haul activation is a hidden prerequisite. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Committed `grade_moisture_settlement` records `settle_elevator OK` and +43,691c cash; no defect-vs-clean counterfactual. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09, resolved-since-v1 list, and fix order. |

## Cross-cutting facts

- `settle_elevator` is registered at `tools/registry/logistics.ts:800-1431` (order 54, phase `M/A/E`); the no-lot calculator branch returns `OK` with `calculator:true` and no state change (`:811-821`), while the lot path ignores caller price/basis/premium (`:885-887,1307-1311`).
- `inspectionDefectReveal` (`engine/elevator.ts:627`) is called only when `input['inspect'] === true` (`logistics.ts:1033-1045`); a revealed defect steps `effectiveGrade` down `BIN_GRADE_LADDER` (`:1050-1060`) and adds `dockageCents` to `extraDockageCents` (`:1140,1159-1160`). [[lat.md/marketing-channels#Marketing channels#Elevator and freight]]
- `binGradeAfterMixing` (`elevator.ts:700`) is called at `logistics.ts:1049` with the moisture spread computed from `originStructureId ?? storageStructureId` (`:990-1018`); `crop-haul.ts:76-91` preserves `harvestReport` and `originStructureId`.
- `gradeDiscountFromPriceCents` (`engine/market-sale-paths.ts:48`) is called at `logistics.ts:1144-1148` for the ticket line; `gradeHaircutCents` (`:1153-1158`) is the raw-gross minus paid-price difference, so the haircut is printed but not debited twice.
- `settledLotPriceCents` (`market-sale-paths.ts:109-191`) is called at `logistics.ts:1064-1097` with grade, `valueCents`, `settledValueFactor`, `qualityIndex`, buyer score and delivery-miss penalty; its price goes to `sellSpotLot` (`:1169-1180`), and dockage/queue post to cash (`:1181-1229`). [[lat.md/enterprise-economics#Enterprise economics#Chains and sale paths]]
- `buildSettlementTicket` (`engine/elevator.ts:753`) is called at `logistics.ts:463` and via `elevatorSettlementWithReputation` (`:1245-1249`); `elevatorSettlementCents` (`:264-271`) delegates to it but has no production caller. [[lat.md/marketing-channels#Marketing channels#Elevator and freight]]
- `buildObservation` (`observe.ts:1179-1249`) exposes `saleableLots` with `grade`, `moisturePct`, `mycotoxinRiskIndex`, `wetHoldingHours` and `enablingTool:'sell_spot'` (`observe-views.ts:320-376`); no `dockage`, `inspect` or elevator opportunity is published.
- `selectElevatorBuyer` (`elevator.ts:551`), `storageCarryVsSpot` (`:802`) and `harvestIntakeCeiling` (`:894`) have definitions only; `schedule_haul_booking` appears in `tools/input-schema-fallbacks.json` but no `.ts` tool registers it (live paths are `haul_load`, `schedule_delivery`, `sell_spot scheduleHaul`). [[lat.md/marketing-channels#Marketing channels#Elevator and freight]]
- `docs/reference/scripted-year-baseline.json:125-143` records `grade_moisture_settlement` with `settle_elevator OK`, `ledgerBalanced:true` and `targetValueFlowCents:43691`; `:14-44` gives seed 1 −470,673c and seeds 2/3 +883,993c / +1,511,275c. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- `README.md:3` and `lat.md/validity-evidence.md:11` quote different profit figures than the committed JSON; phase clock is 1460 ticks (`engine/clock.ts:20`, `core/calendar.ts:30`). [[lat.md/simulation#Simulation core#Phase clock]]
