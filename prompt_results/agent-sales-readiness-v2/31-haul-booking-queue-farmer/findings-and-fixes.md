# Findings and fixes — haul booking queue farmer (v2)

Severity-ranked findings from an original, source-verified audit of the slot-constrained haul loop. Every section-4 symbol was opened in current source and its callers traced across `src/` and `tests/`; dispatcher registration, canonical booking, night miss detection, ledger postings and the committed reference artifact were checked. One fixed-seed (`--seed 1`) probe was attempted and failed with injected I/O errors on three retries, so no runtime result is claimed (F-09). No live model provider was used. Where a v1 gap is now closed, it is listed under **Resolved since v1** rather than reported as open.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | No shipped driver or committed artifact exercises booking → haul → settle; the reference year never uses the slot mechanic. | 8 |
| F-02 | **Medium-High** | No slot/queue/freight/delivery-miss view or haul enabling opportunity in `buildObservation`. | 1, 2 |
| F-03 | **Medium** | No-lot `settle_elevator` calculator accepts a caller price and returns a `settlementCents` figure with no state mutation. | 5, 8 |
| F-04 | **Medium** | `haul_load` binds but does not activate the `haul_grain` work order; grain lands only after a second tool call. | 5 |
| F-05 | **Medium** | Missed-window penalty is a deferred fund marker with no cash debit at the miss night and no dedicated alert. | 6, 7 |
| F-06 | **Medium-Low** | Doc-named elevator helpers (`elevatorSettlementCents`, `selectElevatorBuyer`, `gradeDiscountTableCents`, `storageCarryVsSpot`, `harvestIntakeCeiling`, `ELEVATOR_HANDLING_CENTS_PER_BU`) have no live production caller. | 3, 8 |
| F-07 | **Low** | Prose baseline (`README.md:3`, [[lat.md/validity-evidence#Baselines]]) disagrees with the committed JSON profit values. | 8 |
| F-08 | **Info (works)** | Cap rejection, canonical booking, freight and queue-idle cash postings, ranked buyer persistence, standing-priced settlement, caller-price rejection and night miss detection are all live. | all |
| F-09 | **Info** | Fixed-seed probe unreproducible: three attempts failed with `EIO reading .../cli.ts` and a transient missing-module error. | all |

---

## F-01 — High — no driver or artifact exercises the hauled-slot path

- **Evidence:** `src/farmbench/runner/scripted.ts:721-725,1019-1024,1093-1098,1117-1122` calls `sell_spot {scheduleHaul:true}` and `dry_batch` but never `schedule_delivery`, `haul_load`, `activate_work_order` or `settle_elevator`. `docs/reference/scripted-year-baseline.json` lists `mechanicScenarios` `pulse_grain_sale`, `limit_order_fill`, `futures_options_settlement`, `grade_moisture_settlement`, `specialty_ip_malting_sale`, `certification_welfare_sale`, `livestock_cull_auction`, `machinery_resale_auction`, `structure_land_sale`, `energy_biogas_ecosystem_credits`, `custom_hire`, `forage_byproduct_sale` — no haul/booking/settlement row.
- **Effect:** the slot, freight and queue mechanics are real when invoked manually but have no season-level NAV, cash or standing evidence; an agent has no reference trajectory for this strategy. [[lat.md/validity-evidence#Baselines]]
- **Fix:** add a delivery-enabled seed-1 driver that books, hauls, activates and settles, commit its `cashCents`/receivables/NAV/buyerScore delta as a `mechanicScenarios` row, and add a slot-on vs slot-off counterfactual in `scripts/check-reference-year.ts`. [[lat.md/validity#Publication gates]]

## F-02 — Medium-High — orientation has no slot, queue, freight or miss view

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts:1179-1249`) and `SalesObservation` (`observe.ts:639-642`) publish `saleableLots`, `capacity`, `opportunities` and `storage`, but no `elevatorSlots`, `haulQuotes`, `queuedBu` or `freight`; `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts`) has no haul/settle lever. The new read tool `get_elevator_matrix` (`src/farmbench/tools/registry/logistics.ts:403-507`) helps, but it has no fallback-schema entry (`input-schema-fallbacks.json`) and `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:346-468`) omits `bushels`, `quantityBu` and `dest`.
- **Effect:** remaining slots and destination economics are not observable in the primary payload; an ad-hoc crop+quantity ranking call is not expressible through the generated schema, forcing discovery by rejected tool calls.
- **Fix:** add an `elevator` observation slice from `bookedDeliveryBu`, `ELEVATOR_DAILY_BU_CAP` and `rankHaulDestinations`, a `hauled_sale` opportunity with `enablingTool:'schedule_delivery'`, and a `get_elevator_matrix` fallback entry. [[lat.md/tool-catalog#Observation and memory]]

## F-03 — Medium — no-lot calculator is a caller-priced, no-state no-op

- **Evidence:** `settle_elevator` with no `lotId` computes `quantityBu*priceCentsPerBu - discount - drying` and returns `{code:'OK', data:{settlementCents, calculator:true}}` with the untouched state (`src/farmbench/tools/registry/logistics.ts:811-821`). The lot path deliberately ignores caller price/basis/premium and reports `ignoredArgs` (`:885-887,1307-1311`).
- **Effect:** an agent can read a self-authored settlement number that never posts cash; this is the single place a caller price is not rejected.
- **Fix:** return `code:'PREVIEW_ONLY'` with no `settlementCents` label implying cash, and add a test proving the calculator branch leaves `finance.cashCents` and the ledger unchanged.

## F-04 — Medium — haul work order is bound but not activated

- **Evidence:** `haul_load` returns `enablingTool:'activate_work_order'` (`logistics.ts:697`) after `createOperationWorkOrder` (`:640-650`); grain reaches an elevator lot only when `applyHaulWorkOrder` runs (`src/farmbench/engine/crop-haul.ts:24-110`, invoked from `src/farmbench/engine/crop-completion.ts:1400` and `crop-operations.ts:1008`). No activation happens inside `haul_load`.
- **Effect:** an agent that stops after `haul_load` sees freight charged and a work-order id but no payable lot; `settle_elevator` returns `NOT_AT_ELEVATOR` (`logistics.ts:841-850`).
- **Fix:** auto-activate when scheduler capacity allows or expose a combined `book_and_haul` tool; at minimum return the exact `activate_work_order` arguments in `haul_load.data`. [[lat.md/tool-domains#Work-order tools]]

## F-05 — Medium — missed-window penalty is deferred and unalerted

- **Evidence:** `applyDeliveryWindowMisses` writes only `funds['delivery_miss:'+buyer]` and `counterpartyStanding` plus a generic `DELIVERY_WINDOW_MISSED` notice (`src/farmbench/engine/market-system.ts:669-705`). `deliveryMissPenaltyCents` (`:625-632`, 8¢/bu) is charged only when a later `settle_elevator` to that buyer occurs (`logistics.ts:902,1096,1254-1261`). No miss alert source exists in `buildObservation` (`observe.ts:1179-1249`).
- **Effect:** a miss that is never followed by a sale to that buyer costs nothing, and the agent gets no labelled pending-penalty signal.
- **Fix:** post an 8¢/bu cash/payable debit on the miss night, keep the fund as reconciliation only, and add a `deliveryMissedAlerts()` observation source with `enablingTool:'schedule_delivery'`. [[lat.md/events-markets#Markets and prices]]

## F-06 — Medium-Low — documented helpers with no live production caller

- **Evidence:** caller traces find no `src/` production caller for `elevatorSettlementCents` (`src/farmbench/engine/elevator.ts:264-279`), `selectElevatorBuyer` (`:551`), `gradeDiscountTableCents` (`:291-296`), `storageCarryVsSpot` (`:802`), `harvestIntakeCeiling` (`:894`) or `logistics.ts#ELEVATOR_HANDLING_CENTS_PER_BU` (`:85`). They appear only in definitions, public re-exports (`src/farmbench/public/engine.ts:476,814`; `public/engine-markets.ts:38,40`) and tests, yet [[lat.md/marketing-channels#Elevator and freight]] presents several as the settlement path. The live fee is a private 3¢/bu constant (`src/farmbench/engine/crop-haul.ts:13,39-41`).
- **Effect:** an agent following the docs targets helpers the dispatcher never runs and may misjudge where grade/freight math is applied.
- **Fix:** wire the useful helpers into the live settlement/booking path or label them explicitly as published legacy lookups, and unify the two handling constants.

## F-07 — Low — prose baseline drifts from the committed artifact

- **Evidence:** `README.md:3` and [[lat.md/validity-evidence#Baselines]] (line 11) report seed 1–3 profit −478,835 / +945,707 / +1,469,650 cents; `docs/reference/scripted-year-baseline.json` records −470,673 / +883,993 / +1,511,275.
- **Effect:** readers cannot trust the profitability signal attached to the score this persona is expected to move.
- **Fix:** regenerate prose and artifact together and make `scripts/check-reference-year.ts` assert agreement on the quoted numbers. [[lat.md/validity#Calibration and performance]]

## F-08 — Info (verified working, no fix required)

- **Evidence / live-caller chains:**
  - `schedule_delivery` cap and `nextAvailableDay` (`logistics.ts:721-798`) and `haul_load`'s `SLOT_REQUIRED` booking guard (`:581-599`), both on `ELEVATOR_DAILY_BU_CAP` (`:82`) through `canonicalDeliveryDest` (`:108-120,275`).
  - Freight posted as marketing debit / cash credit with recomputed `finance.cashCents` (`logistics.ts:658-684`); queue idle posted to cash at settlement (`:1210-1230`).
  - `rankHaulDestinations` live in `get_elevator_matrix` (`:439`), `haul_load` (`:569`), `settle_elevator` (`:863`) and `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:202`); ranked id persisted on the received lot (`src/farmbench/engine/crop-haul.ts:93`) and read back (`logistics.ts:856-862`).
  - `applyDeliveryWindowMisses` night detection/notice/standing/fund (`market-system.ts:639-706`, caller `:250`); standing folded into the settlement score (`logistics.ts:889-901`).
  - Caller price/basis/premium ignored on the lot path with `ignoredArgs` (`logistics.ts:885-887,1307-1311`); real cash posting via `sellSpotLot` (`:1169-1182`).
  - Tool registration (`src/farmbench/tools/registry.ts:145`) and 1,460-tick clock (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). [[lat.md/simulation#Phase clock]]
- **Effect:** the loop is not cosmetic when explicitly invoked — slot, freight, queue, standing and cash are genuine state effects.
- **Fix:** none; preserve as regression assertions while closing F-01–F-07.

## F-09 — Info — fixed-seed probe unreproducible in this environment

- **Evidence:** three attempts of `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe node_modules/.bin/bun src/farmbench/cli.ts run --seed 1` failed: `EIO reading ".../cli/commands/smoke.ts"`, `Cannot find module './cli/commands/archive-run.ts'`, `EIO reading ".../cli/commands/report.ts"`, `EIO reading ".../version.ts"`. The shared brief documents the same 9p/EIO pattern. Nothing was fabricated and no live provider was invoked.
- **Effect:** runtime values in this audit come from source caller chains and the committed JSON artifact, not from an observed transcript.
- **Fix:** re-run the same fixed-seed probe on a stable filesystem in CI and commit the observed tool transcript as durable evidence. [[lat.md/validity-evidence#Baselines]]

---

## Resolved since v1

These v1 gaps were re-opened in current source and are **not** reported above:

- **Ranked destination id broke booking binding (v1 F-02/F-09):** `canonicalDeliveryDest` (`src/farmbench/tools/registry/logistics.ts:108-120`) and `bookedDeliveryBu` canonicalization (`:275`) make a default `elevator` booking cover a ranked `spot_elevator` haul; slot cap is now one physical key.
- **Missed-window standing was cosmetic (v1 F-04):** `settle_elevator` averages `counterpartyStanding` into `buyerScore` (`logistics.ts:889-901`) and prices with it (`:1064-1102`).
- **Queue wait was uncharged/self-referential (v1 F-03):** NPC occupancy now feeds queue via `competitorQueueBuForDay` (`logistics.ts:135-143,211,300`) and idle cost is posted to cash (`logistics.ts:1210-1230`).
- **Doc-named helpers dead (v1 F-07, partial):** `binGradeAfterMixing` is live at `logistics.ts:1049`; `elevatorSettlementCents` now delegates to the canonical ticket (`src/farmbench/engine/elevator.ts:270-272`) though it still has no production caller (F-06).
- **Baseline prose/all-three-profitable claim (v1 F-11):** the JSON was regenerated and seed 1 is now unprofitable (`docs/reference/scripted-year-baseline.json`); the residual numeric mismatch is F-07.

## Recommended fix order

1. **F-01** — ship a delivery-enabled driver and commit hauled-year cash/NAV/standing evidence; without it the persona has no season to audit.
2. **F-02** — expose slots, queue, freight and a haul enabling opportunity in observation, and make `get_elevator_matrix` schema-expressible.
3. **F-04, F-03** — make the haul work order reach a payable lot without a second call and close the caller-priced calculator seam.
4. **F-05** — collect the miss penalty at the miss night with an actionable alert.
5. **F-06, F-07** — reconcile docs with live callers and with the committed baseline artifact.
6. **F-09** — re-run the fixed-seed probe on a stable mount and keep F-08's verified mechanics as regression assertions.
