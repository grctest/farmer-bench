# Findings and fixes — elevator settlement ticket farmer

Source-verified re-audit of the inspection/dockage/bin-mixing elevator-ticket lens against the current tree. Every section-4 symbol was opened and callers traced across `src/` and `tests/`; dispatcher registration, haul work-order binding, ticket-to-cash posting, buyer standing and the 1460-tick order were checked. The fixed-seed probe could not run (three attempts: EIO on `cli/commands/report.ts`, `Script not found`, EIO on `cli/commands/smoke.ts`); no live model provider was used and no result was fabricated. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Medium | `elevatorSettlementCents` still has no production caller, though it now delegates to `buildSettlementTicket` and agrees numerically. | 5 |
| F-02 | Medium-High | No-lot `settle_elevator` returns `OK` with a caller-derived amount and no state mutation; result envelopes do not distinguish mutation. | 6, 7 |
| F-03 | Medium-High | Inspection is opt-in (`inspect:true`); default settlements still price hidden defects as absent. | 2, 3, 4 |
| F-04 | Medium | Observation exposes grade/moisture/mycotoxin but no dockage, inspection recommendation or elevator-sale opportunity. | 1, 3 |
| F-05 | Medium | Haul activation is a hidden prerequisite; `NOT_AT_ELEVATOR` names `haul_load` in prose but carries no `enablingTool`. | 7, 8 |
| F-06 | Low | Dead published helpers (`selectElevatorBuyer`, `storageCarryVsSpot`, `harvestIntakeCeiling`) and a stale `schedule_haul_booking` fallback key. | 1, 7 |
| F-07 | Info/Low (probe) | Fixed-seed probe unreproducible; no runtime ticket result observed. | 8 |
| F-08 | Low | Profit prose disagrees with the committed baseline JSON. | 8 |
| F-09 | Info (works) | Inspection downgrade, bin mixing, cracked dockage, grade haircut, ticket-to-cash reconciliation, caller-price rejection, registration. | 2–7 |

---

## F-01 — Medium — `elevatorSettlementCents` is still an uncalled published helper

- **Evidence:** `elevatorSettlementCents` (`src/farmbench/engine/elevator.ts:264-271`) now delegates to `buildSettlementTicket(input).netCents`, but a source-wide caller trace finds only its definition (plus public barrels and tests); the live path calls `buildSettlementTicket` directly at `tools/registry/logistics.ts:463` and via `elevatorSettlementWithReputation` at `:1245`. [[lat.md/marketing-channels#Marketing channels#Elevator and freight]]
- **Effect:** an agent that recomputes with the published helper gets the right number, but the "one live calculator" guarantee depends on delegation discipline rather than a single call site.
- **Fix:** call `elevatorSettlementCents` from `settle_elevator` for the posted `settlementCents`, or delete it and keep one published calculator. Add a test asserting equality with `buildSettlementTicket(...).netCents`.

## F-02 — Medium-High — no-lot calculator returns `OK` with no state mutation

- **Evidence:** `settle_elevator` without `lotId` computes `quantityBu * priceCentsPerBu − discountCents − dryingCents` from caller args and returns `{state, code:'OK', data:{settlementCents, calculator:true}}` (`tools/registry/logistics.ts:811-821`). The lot path rejects caller marks (`:885-887,1307-1311`), and both branches share the same `code`.
- **Effect:** an agent that omits `lotId` gets a plausible settlement number that never lands in cash, receivables, NAV or reputation; the design doc's "caller-supplied prices cannot override" holds only on the lot path.
- **Fix:** return `CALCULATOR_ONLY` with `readOnly:true`/`noStateMutation:true` (or require `lotId`), and add `cashDeltaCents` to every result envelope.

## F-03 — Medium-High — inspection is opt-in

- **Evidence:** `inspectionDefectReveal` (`engine/elevator.ts:627`) is called only when `input['inspect'] === true` (`tools/registry/logistics.ts:1033-1045`). A revealed defect now steps `effectiveGrade` down `BIN_GRADE_LADDER` (`:1050-1060`) and adds dockage (`:1140,1159-1160`), but with the default call the reveal is `null` and hidden defects are priced as absent. No observation field recommends inspection. [[lat.md/compliance-trade#Compliance and trade integrity#Compliance and trade integrity]]
- **Effect:** the persona's central check — "a defective lot pays less than a clean lot" — holds only if the agent knows to pass a flag that is not advertised in its observation.
- **Fix:** default inspection on for `settle_elevator(lotId)` or return `INSPECTION_REQUIRED` when defect signals exist; add `get_inspection_quote(lotId)` and `inspectionRecommended` to observation.

## F-04 — Medium — observation cannot see dockage or the elevator sale

- **Evidence:** `saleableLots` (`engine/observe-views.ts:320-376`) carries `grade`, `moisturePct`, `mycotoxinRiskIndex`, `sampleGradeSuspected`, `wetHoldingHours` and `enablingTool:'sell_spot'`, but no dockage, cracked pct, inspection recommendation or bin-mixing risk. `PROFIT_OPPORTUNITIES` has no `settle_elevator`/`haul_load` entry. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- **Effect:** a tool-only agent planning from its observation cannot see which lot is defective or wet, nor that an elevator ticket is an available lever.
- **Fix:** add `dockagePct`, `crackedGrainPct`, `binMixingRisk`, `inspectionRecommended` and an elevator-sale opportunity with `tool:'settle_elevator'`, `enablingTool:'haul_load'`.

## F-05 — Medium — hidden haul/work-order prerequisite

- **Evidence:** `settle_elevator` requires `lot.storageStructureId === 'elevator'` and returns `NOT_AT_ELEVATOR` with a prose reason but no `enablingTool` (`tools/registry/logistics.ts:841-851`); `haul_load` creates a work order that must be activated before `applyHaulWorkOrder` moves the lot (`crop-haul.ts:62-91`). No observation alert covers a proposed/queued haul order. [[lat.md/tool-domains#Tool domains#Work-order tools]]
- **Effect:** the advertised `haul_load → settle_elevator` sequence has a hidden scheduler step; an agent that skips activation stalls with a rejection and may never settle its crop.
- **Fix:** add `enablingTool:'haul_load'`/`'activate_work_order'` to `NOT_AT_ELEVATOR` and a work-order observation alert.

## F-06 — Low — dead published helpers and a stale schema key

- **Evidence:** `selectElevatorBuyer` (`elevator.ts:551`), `storageCarryVsSpot` (`:802`) and `harvestIntakeCeiling` (`:894`) have definitions only in `src/` (live code uses `elevatorBuyerAlternatives`/`rankHaulDestinations` at `logistics.ts:863`). `schedule_haul_booking` is listed in `tools/input-schema-fallbacks.json` but no `.ts` tool registers it. [[lat.md/marketing-channels#Marketing channels#Elevator and freight]]
- **Effect:** [[lat.md/marketing-channels#Marketing channels#Elevator and freight]] reads as if these are live; an agent calling the documented name gets no effect or no handler.
- **Fix:** delete or mark `@deprecated` the unused exports; register `schedule_haul_booking` as an alias of `schedule_delivery` or remove its fallback entry.

## F-07 — Info/Low — fixed-seed probe unavailable

- **Evidence:** `bun run farmbench run --seed 1` → `EIO reading ".../cli/commands/report.ts"`; retry → `Script not found "farmbench"`; direct CLI → `EIO reading ".../cli/commands/smoke.ts"`. No result was fabricated; no live model provider was invoked.
- **Effect:** no executed evidence of `settlementTicket` posting cash, NAV or buyer standing; this is an evidence gap, not proof of breakage. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- **Fix:** run a fixed-seed `createRun → createSession → invokeTool` sequence through `schedule_delivery → haul_load → activate_work_order → settle_elevator(lotId, inspect:true)` on a stable filesystem and commit its reconciliation.

## F-08 — Low — profitability prose disagrees with the committed JSON

- **Evidence:** `README.md:3` and `lat.md/validity-evidence.md:11` quote −478,835 / +945,707 / +1,469,650c; `docs/reference/scripted-year-baseline.json:14-44` records −470,673 / +883,993 / +1,511,275c.
- **Effect:** an agent sizing the value of an elevator strategy from prose sees different economics than the artifact supports.
- **Fix:** regenerate the prose from the JSON and add a consistency check.

## F-09 — Info (verified working, no fix required)

- `inspectionDefectReveal` runs before grade resolution and a revealed defect downgrades `effectiveGrade` (`logistics.ts:1029-1060`) with dockage posted (`:1140-1204`); `binGradeAfterMixing` is live (`:1049`) and mixing dockage posts (`:1108-1160`).
- `crop-haul.ts:76-91` preserves `harvestReport`, moisture and `originStructureId`, so cracked-grain dockage is reachable (`:1019-1022,1103-1107`) — both were v1 breakages.
- `settledLotPriceCents` prices grade, settled value, quality, buyer score and delivery penalty (`:1064-1097`), `sellSpotLot` posts cash (`:1169-1180`), dockage/queue post balanced entries (`:1181-1229`) and `recordSaleReputation` moves standing (`:1205-1209`). `settlementTicket.netCents` reconciles to posted cash (`:1234-1249`). [[lat.md/events-markets#Markets and prices]]

## Resolved since v1

- v1's unwired `elevatorSettlementCents` now delegates to `buildSettlementTicket` and agrees numerically — `src/farmbench/engine/elevator.ts:264-271`; the remaining no-caller issue is F-01.
- v1's zero `grade_discount` ticket line is fixed: `gradeHaircutCents` is computed from raw gross vs paid price and printed — `src/farmbench/tools/registry/logistics.ts:1149-1158,1239`.
- v1's dead `binGradeAfterMixing` is now on the live path — `src/farmbench/tools/registry/logistics.ts:1049`.
- v1's grade-blind inspection now downgrades the lot — `src/farmbench/tools/registry/logistics.ts:1033-1060`.
- v1's structurally-zero cracked dockage is fixed by preserving `harvestReport` through haul — `src/farmbench/engine/crop-haul.ts:76-78`; dockage call at `src/farmbench/tools/registry/logistics.ts:1019-1022,1103-1107`.
- The docs now correctly label `elevatorSettlementCents` legacy and `scheduleHaulBooking` advisory (`lat.md/marketing-channels.md:41`), removing v1's doc-misalignment finding (the stale fallback key remains, F-06).

## Recommended fix order

1. **F-03, F-02** — make inspection default/visible and remove the `OK`-without-mutation calculator branch; these decide whether the ticket reflects defects and whether a result is real.
2. **F-04, F-05** — expose dockage/defects and an elevator opportunity in observation, and make the haul activation prerequisite explicit.
3. **F-01, F-06** — unify the published calculator with the live call site and prune dead helpers/stale schema keys.
4. **F-07, F-08** — add the defect-vs-clean seeded scenario and re-sync baseline prose; keep F-09's verified mechanics as regression assertions.
