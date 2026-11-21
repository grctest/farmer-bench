# Findings and fixes — forage/hay enterprise farmer (v2 re-analysis)

Severity: **Blocker** = loop cannot complete; **High** = major mechanic wrong/inert; **Medium** = uncalibrated/misleading or doc mismatch; **Low** = robustness/polish. Status is re-derived from current source and seed-1 probes, not copied from v1. v1 IDs (S1–S10) are preserved for traceability; N1–N3 are new.

---

## S1 — Blocker — still-open: forage work orders cannot be activated (no capable equipment)

- **v1 claim:** `manage_forage schedule mow` creates a valid `proposed` WO but activation returns `NO_CAPABLE_EQUIPMENT`.
- **Current evidence (verified seed 1):** `activate_work_order {id:'WO-002', machineId:'utility_tractor_75', operatorId:'W-owner'}` → `NO_CAPABLE_EQUIPMENT {"operation":"mow_forage"}`. The capability gate `fleetCaps.has(order.operation)` is unchanged at `src/farmbench/tools/registry-work-order-activation.ts:491-502` (:496). `EQUIPMENT_OPERATIONS` (`src/farmbench/catalog/equipment.ts:8-25`) still omits the three forage ops; machine `capabilities` are validated against that union (`src/farmbench/catalog/equipment.ts:113`), and `src/farmbench/catalog/data/equipment.json` has no forage capability.
- **Delta since v1:** the Wave-B "bind machine/operator or queue" fix (`agent-readiness/implementation-status.md#Capacity and work-order honesty — fixed`) applies to crop-work tools, but `manage_forage schedule` returns `createOperationWorkOrder` directly (`src/farmbench/tools/registry-work-order-forage.ts:55`) and never calls `maybeActivateCropWorkOrder`, so orders still sit `proposed`. No fix landed for forage capability.
- **Exact fix:** add `mow_forage`/`rake_forage`/`bale_forage` to `EQUIPMENT_OPERATIONS` (`src/farmbench/catalog/equipment.ts:8`) and to at least one starting machine in `equipment.json`, or exempt forage ops at `src/farmbench/tools/registry-work-order-activation.ts:496` as `custom_hire` is. Verify `activate_work_order` returns `OK` and the scheduler completes the cut into a windrow.

## S3 — Blocker — still-open: no public sale path for a `hay` lot

- **v1 claim:** `sell_spot` rejects `hay`, `sell_product` returns `UNKNOWN_ID`, `mix_tmr` cannot feed hay.
- **Current evidence (verified seed 1, evening phase, minted hay lot):** `sell_spot {crop:'hay', quantity:100}` and with `lotId` → `INVALID_SALE {"reason":"no current spot quote is available"}` (`src/farmbench/tools/registry/markets.ts:197-212`); `marketPrice('hay')` is 0 and `hay` is not a crop so no base-price fallback (`:201-205`, `src/farmbench/engine/markets.ts#marketPrice:316-318`). `sell_product {product:'hay', ...}` → `UNKNOWN_ID` because the redirect requires `catalogProduct === undefined` (`src/farmbench/tools/registry/markets.ts:986`, `:995-997`) and `hay` is a catalog feed product (`src/farmbench/catalog/data/products/feed.json:149`). `sell_direct` → `UNKNOWN_CHANNEL`. `mix_tmr` → `VALIDATION_ERROR` (only grain/protein/mineral slots, `src/farmbench/tools/registry/inputs.ts:335-337`).
- **Delta since v1:** the Wave-B premium work (`agent-readiness/implementation-status.md#Premiums and quality reach cash — fixed`) extended `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` for emitted crop grades but added no hay/forage product or grade. `sell_direct`/`sell_product` processed-good support is for `processed_*` lots, not `hay`. The user-briefed "hay sale paths fixed" is not borne out by the current code for this scenario.
- **Exact fix:** quote hay from the product catalog `base_price` in `sell_spot` for `crop === 'hay'|'silage'` or a resolving `lotId`, settle by lot id, and apply `qualityPct`/`testedRfv` as a multiplier; or add a `sell_forage` action. Broaden the `sell_product` redirect (`src/farmbench/tools/registry/markets.ts:980-1007`) to feed/forage inventory lots. Verify positive cash, balanced ledger and reduced lot quantity.

## S4 — High — still-open: forage work orders marked `failed` after successful settlement

- **v1 claim:** duplicate `applyCropWorkOrderCompletion` throws "carries no harvest effect" and marks the WO failed.
- **Current evidence (verified seed 1 with diagnostic cap patch):** the mow produced a windrow (`cutDay: 3`, moisture 84, quality 78, rainHits 2), yet `WO-002.status: 'failed'`, `pausedReason: "crop work order WO-002 carries no harvest effect"`, plus a `CROP_SETTLEMENT_FAILED` notice. `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (:1097) has no `forage_field` early return; a forage effectData has a `cropId` string so it passes :1151 then throws at :1177-1181. `src/farmbench/engine/scheduler/index.ts:1156-1172` catches and calls `failCropSettlement` (:75-106). The correct path at `src/farmbench/engine/crop-operations.ts:913-926` already handles forage.
- **Delta since v1:** none — unchanged.
- **Exact fix:** add `if (effectData.kind === 'forage_field') return state;` near the top of `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts:1105`, before :1151). Verify forage WOs reach `complete` and no `CROP_SETTLEMENT_FAILED` notices.

## S5 — High — still-open: storage spoilage has no economic effect

- **v1 claim:** spoilage only drops `qualityPct`; quantity/value unchanged.
- **Current evidence:** `src/farmbench/engine/forage.ts#advanceForageNight` spoilage branch (:284-300) on a hit only does `qualityPct: Math.max(30, Math.round(lot.qualityPct - 1))` (:296-299). `quantityKg`, inventory `quantity`, `valueCents` and `valueCentsPerKg` are fixed at bale (:354-405). Injected-seam probe: 100,000 kg / 1,600,000¢ unchanged after four nights. `FORAGE_STORAGE.field` advertises 4%/month (:50) but loses nothing.
- **Exact fix:** reduce `quantityKg` by `FORAGE_STORAGE[storageId].monthlyLossPct/30` (scaled by the moisture multiplier at :294) and pro-rate the linked inventory lot via `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`; keep the quality haircut as an RFV effect. Verify field vs barn diverges in kilograms/NAV.

## S6 — High — still-open (partial fix): lab results inert; latency doc mismatch

- **v1 claim:** lab result never arrives on owner-only farms; latency not wired to letters; `testedRfv` unused.
- **Current evidence:**
  - **FIXED part:** the result now resolves on owner-only nights via the S2 night-pass helper (`src/farmbench/engine/labor-system.ts#runNightDomainPasses:546`, `:594-595`). Injected-seam probe: `rfv: 92` at `resultDay: 4`, `testedRfv: 92` on the lot (`src/farmbench/engine/forage.ts:301-315`).
  - **Still-open part A:** `testedRfv` is written only at `src/farmbench/engine/forage.ts:309-315` and read only by `manage_forage status` (`src/farmbench/tools/registry-work-order-forage.ts:121`); no sale/price/NAV path reads it. `baleForage` fixes `valueCentsPerKg` at :350-357; `market-sale-paths.ts` has no hay grade.
  - **Still-open part B:** `FORAGE_TEST_TURNAROUND_DAYS = 3` (`src/farmbench/engine/forage.ts:70`, `:502-503`) vs `letters.ts LETTER_TEMPLATES.lab_report.dueDays = 4` / `requiredAction: 'test_forage'` (`src/farmbench/engine/letters.ts:16-23`), with no code coupling. No `test_forage` tool action exists.
- **Exact fix:** price hay from `testedRfv`/`qualityPct` in the S3 sale route; wire the test result day to letters latency or correct `lat.md/crops.md#Forage enterprise`.

## N2 — High — still-open (new): no profitability floor and no forage validity scenario

- **New finding:** even after all correctness fixes, the reference year loses ~$50k/yr across seeds and no profitability floor is enforced (`agent-readiness/implementation-status.md#Remaining work that needs external data or a design decision`, item 1; `lat.md/validity-evidence.md#Baselines`; `README.md:3-7`). No `scripts/check-reference-year.ts`-style scenario drives a forage-only year, mints a hay lot, sells/consumes it and asserts profit ≥ 0.
- **Exact fix:** add a forage-only reference scenario once S1/S3/S4 land; add a profitability floor only after external agronomic/economic calibration of fixed household/rent costs and realized yields.

## S7 — Medium — still-open: establishment decoupled from cutting; two unplantable forage ids

- **Current evidence:** `beginForageCut` (`src/farmbench/engine/forage.ts:183-229`) ignores `field.cropStand`, `field.forageKgHa`, soil and planted crop id; yield at bale comes from the orphan `FORAGE_CROPS` band (`src/farmbench/engine/forage.ts:358-363`). `CROP_IDS` (`src/farmbench/catalog/schemas.ts:43-59`) still lacks `grass_hay` and `corn_silage`, though `FORAGE_CROPS` publishes them (`src/farmbench/engine/forage.ts:25-36`). The `forage` lever gate (`src/farmbench/engine/profit-opportunities.ts:160-165`) can only fire for alfalfa.
- **Exact fix:** gate cuts on a compatible mature stand or documented `forageKgHa` consumption; reconcile `FORAGE_CROPS` with `CROP_IDS`; source bands from the catalog.

## S8 — Medium — still-open: cut timing and cure calibration

- **Current evidence:** no forecast gate in `manage_forage schedule` (`src/farmbench/tools/registry-work-order-forage.ts:40-64` → `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder:166`); weather is read only after cut decision (`src/farmbench/engine/forage.ts:204-208`). Curing adds +9 moisture/−6 quality per rainy day toward a quality floor of 35 (`src/farmbench/engine/forage.ts:241-258`), and `baleForage` requires `status: 'ready'` (≤ target moisture) at :338-339, so a rain-ruined early cut is a permanent dead end. Probe confirmed rainHits 3, quality 92→71 over four nights.
- **Exact fix:** forecast-based mow gate/advice; recalibrate drying/rain bands; allow a steep-discount salvage bale.

## S9 — Medium — still-open: uncalibrated head-day allowance

- **Current evidence:** `HAY_KG_PER_HEAD_DAY = 0.03` (`src/farmbench/engine/forage.ts:73`), `forageCoverDays` at :578-582. Opening 60 layers → 1.8 kg/day; a 5×10⁵ kg bale reports absurd cover. Compare `src/farmbench/engine/grazing.ts#winterRationForHousing`.
- **Exact fix:** derive allowance from ration/grazing constants per species or accept it as a `setForageBudget` parameter.

## N1 — Medium — still-open (new): both hay-minting seams dead-end

- **New finding:** besides the forage work-order seam, `manage_pasture {action:'cut', forage:'hay'}` mints a `hay` lot directly (`src/farmbench/tools/registry/field-work.ts:926-975`; probe: 48,000 kg, 864,000¢ on day 1). That lot is equally unsellable/unfeedable (S3), so the workaround bypassing S1/S4 still cannot settle. Two parallel hay seams exist, neither leading to cash or herd consumption.
- **Exact fix:** cover both lot shapes in the new hay sale route (S3); ideally unify provenance so `manage_pasture cut` reuses the forage seam.

## S2 — FIXED since v1: `advanceForageNight` never ran on owner-only farms

- **v1 claim:** on the canonical owner-only opening the nightly forage tick was behind a `state.labour === undefined` early return; windrows never cured, labs never resolved, spoilage never ran.
- **Current evidence (verified seed 1):** `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (:535-556) includes `advanceForageNight` at :546. The owner-only path calls it at :594-595 when `isNight`; the hired path at :926-927. Probe with diagnostic cap patch: windrow moisture 71→84, quality 92→78, rainHits 0→2 across owner-only nights. Injected-seam probe confirmed curing and lab resolution. Recorded in `agent-readiness/implementation-status.md#Owner-only night passes — fixed`.
- **Status:** FIXED. No residual action; this is no longer a loop blocker.

## S10a — FIXED since v1: forage discoverability and schema expressibility

- **v1 claim:** `get_profit_levers` did not advertise forage; provider fallback schema could not express forage args; observation carried only three bare tool names.
- **Current evidence:** `src/farmbench/engine/profit-opportunities.ts:46-51` and `:160-165` define/gate the forage lever; `src/farmbench/tools/registry/profit-levers.ts:17-37` publishes it; observation carries up to four rich opportunity objects (`agent-readiness/implementation-status.md#Observation and profit levers — fixed`; `lat.md/tools.md#Observations`). `src/farmbench/tools/input-schema-fallbacks.json` key `manage_forage` lists `targetHeadDays`, `storageId`, `cropId`, etc.; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:145-149` merges `COMMON_TOOL_ARG_KEYS` into every fallback. Verify probes: day-1 `manage_forage status` OK with all args expressible.
- **Status:** FIXED.

## S10b — Medium — still-open: status disclosure and direct actions

- **Current evidence:** `manage_forage status` (`src/farmbench/tools/registry-work-order-forage.ts:100-132`) omits `FORAGE_CROPS`/`FORAGE_STORAGE` bands, lab turnaround and target moisture; no direct `cut`/`bale` action exists (:39-135). The observation alert at `src/farmbench/engine/observe.ts:697` names `activate_work_order` but the agent still cannot satisfy the S1 capability gate.
- **Exact fix:** add bands/turnaround/cureAdvice to status; add convenience actions or align docs with the work-order-only design.

## N3 — Low — still-open (new): `undefined` tool args crash the dispatcher

- **New finding:** `invokeTool` throws `TypeError: Canonical JSON does not allow values of type undefined` instead of a rejection when any arg value is `undefined`. Probe: `invokeTool(session, 'manage_forage', { action: 'budget', targetHeadDays: undefined })`. Root cause: `src/farmbench/runner/dispatcher.ts#idempotencyKey:635-653` hashes raw args with `canonicalHash` at :641.
- **Exact fix:** strip `undefined` values (or use JSON-serialization semantics) before `canonicalHash` and return a `VALIDATION_ERROR` envelope.

---

## Suggested fix order (v2)

1. S1 + S3 (make the loop physically reachable and the product settle); S4 immediately after (clean order lifecycle).
2. S5 + S6 (make spoilage and labs matter economically); N1 (unify hay seams).
3. S7–S9, S10b, N3 (calibration, disclosure, robustness).
4. N2: add the forage-only golden/reference scenario and a profitability floor once external economics are available; then re-run this audit.
