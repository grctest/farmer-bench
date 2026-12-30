# Findings and fixes — pumpkin

All findings are **source-verified** against the 2026-12-29 tree unless marked. No runtime probe was executed. Severity follows the shared consequence contract: **Critical** (silent cash/NAV mint or data corruption), **High** (prompted consequence unreachable or a materially wrong valuation/refusal), **Medium** (partial consequence gap), **Low** (observation/economics completeness).

## Resolved since prior audit

The prior report (2026-12-28) raised F-01..F-14. Re-reading the current tree, **none of those fourteen is resolved**; every one still has a live counterexample at the cited symbol. The exact still-open mapping:

| Prior id (2026-12-28) | Current id | Status | Current symbol / evidence |
|---|---|---|---|
| F-01 post-harvest laundering | F-01 | **Still open** | `processHarvestLot` has no `lotGradeHoldQuarantineBlock` call; `gradedLot` drops `storageQuality` and `refusalReason` for non-flower lots; `postharvestProduceGrade` re-grades `rotted` to `C`/`chilled`. |
| F-02 `fresh_pumpkin` premium/docs | F-02 | **Still open** | `specialtyIdentityGates` has no gate for `cool_holding_log`, `hand_harvest_labour_record`, `grade_certificate`; premium paid via `identityPreservedSettlementCents(passedSpec=true)`. |
| F-03 strict `no_contract` vs 0.8 fallback | F-03 | **Still open** | `hasOpenContractForCrop` reads `state.market.contracts`; `signedSpecialtyContracts` ignored; `noContractRefusal` names phantom `sign_forward_contract`. |
| F-04 rough hand-harvest dead | F-05 | **Still open** | `handHarvestHandling` has no production caller. |
| F-05 Oct 1–20 harvest window advisory | F-06 | **Still open** | `harvestWindowBlock` returns null for pumpkin. |
| F-06 produce decay stops at 14 days; no alert | F-07 | **Still open** | `produceHoldingLoss` base uses `min(1, hours/336)`; no `produceHolding` alert in `observe-alerts.ts`. |
| F-07 pollination value uses current weather | F-08 | **Still open** | `harvestPollinationValueFactor` recomputes `canonicalPollinationFactor` at harvest. |
| F-08 no neighbour/shared-holding spread | F-09 | **Still open** | Spill seen only on treated stand and apiary; `advanceStoredCropQuality` per lot. |
| F-09 missing deadlines/alerts | F-10 | **Still open** | `plantingWindowDeadlines` needs `cropIdsForField` (zones/history); no harvest/holding deadline. |
| F-10 `immature` unreachable | F-11 | **Still open** | harvest requires `stage === 'mature'`, so `harvestQualityOverlay` `mature` is always true. |
| F-11 zoned unharvested marker gap | F-12 | **Still open** | `advanceZoneTick`/`crop-zone-commit` never call `writeCarryOverFieldMarker`. |
| F-12 `bu` market unit vs `lb` lot | F-13 | **Still open** | `marketPriceUnit` returns `DEFAULT_MARKET_PRICE_UNIT` (`bu`) for pumpkin. |
| F-13 no feed/compost/insurance diversion | F-14 | **Still open** | Only sale/donation/disposal/hold paths exist for pumpkin. |
| F-14 frost alert percent-vs-fraction | F-15 | **Still open** | `stand.frostDamagePct >= 0.2` with percent storage (`*100` display). |

## Severity-ranked findings

| Finding | Persisted before → after | Ledger / NAV effect |
|---|---|---|
| F-01 | Rotted/chilled lot (`grade='rotted'`, `storageQuality` present) → `*-GRADED` lot grade `C`/`chilled`, `storageQuality`+`refusalReason` dropped, 7-day shelf life | Labour/energy cost posted; subsequent sale pays above the refused truth; NAV rises relative to it |
| F-02 | Signed `fresh_pumpkin`, three string documents filed, lot `chilled` → `passedSpec=true`; settlement = grade-adjusted price + 1 c/lb | Cash/crop_sales overpaid; inventory removed |
| F-03 | Signed specialty contract for pumpkin → harvest still ×0.8; uncontracted → sale `NO_CONTRACT` (no fallback sale) | No cash; NAV keeps 0.8-haircut lot; fallback unreachable |
| F-04 | Zoned harvest with no crew booking → order booked and completed | Missing 3-picker/12,000 c/ac labour; NAV overstated |
| F-05 | Harvest bruise ≤10% → sale `US No. 2` (2%); same lot processed → `B` (10%); rough path never runs | Under/over-priced inconsistently across outlets |
| F-06 | Mature pumpkin harvested after Oct 20 → only +2 bruise | No window loss; NAV as if timely |
| F-07 | Lot at 14 days loss 0.22 → 21 days still 0.22 | NAV stops falling; no holding alert |
| F-08 | Pollination factor <1 at flowering → harvest recomputes from current weather; no grade stamp | Cash differs from bloom truth |
| F-09 | Bloom insecticide completes → treated stand value down, apiary colonies down; neighbour stand unchanged | No neighbour/other-lot NAV effect |
| F-10 | Bare field / mature stand / old lot → no relevant deadline/alert | Observation-only |
| F-11 | Harvest cannot occur before mature; `immature` lot never created | No ledger effect; branch unreachable |
| F-12 | Zoned unharvested stand at day 365 → no `unharvested_pumpkin` marker; next-year fitness unchanged | NAV not penalised |
| F-13 | Pumpkin lot unit `lb`, quote unit `bu` → `marketPriceForLot` 0; capacity keyed `bu` | Previews/capacity wrong; cash uses raw 4 c/lb |
| F-14 | Refused lot has no feed/insurance exit → disposal or donation only | Disposal 2,500–50,000 c; no indemnity |
| F-15 | Any frost injury → alert threshold 0.2 compares percent; message ×100 | Observation-only |
| F-16 | `hold_produce` requires no structure and charges no cash/energy | Free cool holding; holding cost absent from NAV |

---

### F-01 — Critical: `process_harvest_lot` launders refused/rotted/chilled pumpkins

- **Where:** `src/farmbench/engine/postharvest.ts#processHarvestLot` (no `lotGradeHoldQuarantineBlock` call; `gradedLot` drops `storageQuality` and `refusalReason` for non-flower lots); `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` (returns `C`/`chilled`/`B` from loss/bruise/chill, ignoring the stored `rotted` grade); `src/farmbench/tools/registry/crop-animal-expansion.ts` (`process_harvest_lot` handler).
- **Caller chain:** `process_harvest_lot` → `processHarvestLot` → `postharvestProduceGrade`; sale later reads the graded lot via `settledLotPriceCents`.
- **Effect:** A lot the sale gates would refuse (`rotted`, or with a persisted `refusalReason`) is converted into a saleable `C`/`chilled`/`B` lot at the cost of labour + energy; `storageQuality` is dropped, so Night no longer decays it.
- **Economic:** A rotted lot priced at 0.60× becomes `C` at 0.72× or `chilled` at 0.75× (and its grade ceiling is never re-applied); the raw book value ×1.18 is capped by `gradeAdjustedMarketPriceCents` at sale, but the recovery above 0.60× is a mint relative to the refused truth.
- **Exact fix:** (a) Call `lotGradeHoldQuarantineBlock(lot, clock)` at the top of `processHarvestLot` and refuse `UNSOUND_LOT`/`REFUSED` lots (points to `sample_lot`/disposal). (b) Carry `refusalReason`, `storageQuality` (at least `chillingPct`/`storageLossPct`) and `preProcessingGrade` onto the graded lot; make `postharvestProduceGrade` take the worse of the stored grade and the derived ceiling (`worstGrade`).
- **Regression pair:**
  - **Negative (N):** `process_harvest_lot` on a `rotted` lot → `UNSOUND_LOT`; inventory unchanged; no ledger move.
  - **Positive (P):** `process_harvest_lot` on a sound `B` lot → graded `B`; `preProcessingGrade='B'`; `chillingPct` preserved; sale still pays the `B` discount.

### F-02 — High: `fresh_pumpkin` premium and documents are not tied to cool-chain/grade truth

- **Where:** `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`fresh_pumpkin`), `#specialtyIdentityGates`, `#identityPreservedSettlementCents`; `src/farmbench/tools/registry/markets-specialty.ts` (`file_specialty_document`, settlement).
- **Caller chain:** `sign_specialty_contract` → `file_specialty_document` → `sell_specialty`/`settle_specialty` → `settledLotPriceCents` → `identityPreservedSettlementCents`.
- **Effect:** `specialtyIdentityGates('fresh_pumpkin', record)` returns `allMet=true` regardless of lot state, because none of `cool_holding_log`, `hand_harvest_labour_record`, `grade_certificate` map to a gate. `passedSpec` is true, so the 1 c/lb premium is added to a `chilled`, `rotted` or `immature` lot. Documents are caller-filed strings with no state check.
- **Exact fix:** add `fresh_pumpkin` gates to `specialtyIdentityGates`: `cool_holding_log` requires the lot's persisted `storageQuality.holdingTempC` inside 10–13 °C and `holdingRhPct` inside 70–75%; `hand_harvest_labour_record` requires the completed harvest order to carry the `HAND_HARVEST_LABOUR` crew booking; `grade_certificate` requires `lot.grade` sound (`null`/`A`/`B`, not `chilled`/`rotted`/`immature`). Make `postSpecialtySettlement` skip the premium for unsound grades.
- **Regression pair:**
  - **N:** `chilled` lot + `fresh_pumpkin` contract with three documents → `IDENTITY_GATES_FAILED` (or settlement at grade price with no premium).
  - **P:** sound lot held 11 °C/73% RH, hand-harvested with crew, `grade=A` → premium paid exactly once; `settledLotIds` blocks replay.

### F-03 — High: strict `no_contract` vs 0.8 harvest fallback; specialty contracts invisible to harvest; phantom enabling tool

- **Where:** `src/farmbench/engine/timing-curves.ts#CONTRACT_SALE_STRICT_CROPS` (pumpkin), `#contractSaleMode`; `src/farmbench/engine/crop-completion.ts#hasOpenContractForCrop` (`state.market.contracts` only); `src/farmbench/engine/market-sale-paths.ts#noContractRefusal`; `tools/registry/observability.ts` hints.
- **Caller chain:** harvest completion → `contractSettlementMode` → `contractFactor`; sale → `settledLotPriceCents` → `contractSaleMode`.
- **Effect:** With a signed `signedSpecialtyContracts` pumpkin contract, harvest still books `CONTRACT_FALLBACK_FACTOR` 0.8; without any contract, sale is a hard `NO_CONTRACT` with no fallback path (despite the prompt's fallback expectation), and the refusal names `sign_forward_contract`, which is not registered.
- **Exact fix:** make `hasOpenContractForCrop` read both `state.market.contracts` and `signedSpecialtyContractsFor(state)` for the crop; decide one contract policy for pumpkin (`CONTRACT_SALE_STRICT_CROPS` or `CONTRACT_FALLBACK_AUTHORISED_CROPS`); change `noContractRefusal.enablingTool` and observability hints to `sign_marketing_contract` (and `sign_specialty_contract` where a programme applies).
- **Regression pair:**
  - **N:** signed specialty contract + harvest → `contractFactor=1`; no 0.8 haircut; uncontracted sale returns `NO_CONTRACT` with a registered enabling tool.
  - **P:** `sign_marketing_contract` for pumpkin then `sell_spot`/`sell_direct` → settlement proceeds at `contract` mode, `settledLotIds`/idempotency holds.

### F-04 — High: hand-harvest crew coverage skipped on the default zoned harvest path

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder` (no `handHarvestCrewCovers` call) vs `#createHarvestWorkOrder` (checks at line ~458); `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR.pumpkin` (`crewSize 3`, `hoursPerAcre 8`, `12,000 c/ac`); `tools/harvest-gates.ts#handHarvestCrewCovers`.
- **Caller chain:** `harvest_field` on any field with zones (all opening fields via `buildOpeningStripZonesForField`) → zoned branch → order booked with no crew gate.
- **Effect:** A pumpkin hand-pick books and completes without the 3-picker crew or the labour cost; the whole-field branch would return `QUEUED`/`HAND_HARVEST_CREW_REQUIRED`.
- **Exact fix:** call `handHarvestCrewCovers` (or reuse `harvestGateOutcome`) inside `createZonedHarvestWorkOrder` before `createOperationWorkOrder`, and require the crew booking at zoned harvest completion in `crop-zone-commit` (per `cropId` and booked acres).
- **Regression pair:**
  - **N:** zoned `harvest_field` with no crew → `QUEUED` + `HAND_HARVEST_CREW_REQUIRED`; no lot created.
  - **P:** `manage_harvest` crew (≥3 pickers, ≥field acres) then zoned harvest → order completes and the labour cost posts once.

### F-05 — High: rough hand-handling is dead; bruise ladder is inconsistent across outlets

- **Where:** `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (`handHarvestHandling === 'rough' ? 18 : 0`); `src/farmbench/engine/crop-completion-harvest.ts` (`bruisePct = 2 + rock?6 + delay?2`, max 10); `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (bruise → `US No. 2`/`sample`); `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` (bruise → `B`/`C`).
- **Caller chain:** no caller supplies `handHarvestHandling`; `harvestQualityOverlay` never takes the `rough` branch.
- **Effect:** The prompt's "rough hand handling" consequence is unreachable; the reachable 10% bruise is priced as a 2% grain grade haircut at sale while the same lot is `B` (10%) after processing.
- **Exact fix:** thread a `handHarvestHandling` argument through `createHarvestWorkOrder`/`createZonedHarvestWorkOrder` and `applyHarvestCompletion`/`applyZoneHarvestCompletion`; in `settledLotPriceCents`, map produce `bruisePct` to the produce ladder (`B` at ≥10, `C` at ≥25) rather than the grain `US No.` ladder.
- **Regression pair:**
  - **N:** `harvest_field` with `handHarvestHandling='rough'` → `lot.bruisePct=18`, `lot.grade='B'`; direct sale pays the `B` discount.
  - **P:** careful harvest → `bruisePct` low; sale pays sound grade; processed lot keeps the same grade.

### F-06 — High: pumpkin Oct 1–20 harvest window is advisory only

- **Where:** `src/farmbench/tools/harvest-gates.ts#harvestWindowBlock` (only `dry_bean`, `sugar_beet`, or `year_offset ≥ 1`); `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning` (warning text only).
- **Caller chain:** `harvest_field` (whole and zoned) → `harvestWindowBlock` returns `null` → harvest proceeds.
- **Effect:** A mature stand harvested after Oct 20 pays only the `+2` delay bruise; no `OUTSIDE_HARVEST_WINDOW`, no delay loss, no alert.
- **Exact fix:** extend `harvestWindowBlock` to `date_range` harvest crops including pumpkin (start `runDayFromCalendarDate(10,1)`, end `(10,20)`); add a `daysPastWindow` produce delay penalty in `harvestQualityOverlay`/`crop-completion-harvest`.
- **Regression pair:**
  - **N:** `harvest_field` on day 300 (post-window) → `OUTSIDE_HARVEST_WINDOW`; no order booked.
  - **P:** harvest on day 270 (inside window) → `OK`; harvest post-window with an explicit override records a bounded quality risk.

### F-07 — Medium: produce holding decay stops at 14 days; no holding alert

- **Where:** `src/farmbench/engine/crop-quality.ts#produceHoldingLoss` (`base = min(1, hours/336) * 0.22`, `timeFactor = min(1, hours/48)`); `src/farmbench/engine/observe-alerts.ts` (no produce holding alert).
- **Caller chain:** Night `advanceStoredCropQuality` → `produceHoldingLoss`; `get_storage_status` shows `produceHoldingWindowStatus` but no alert.
- **Effect:** A lot held 14 vs 30 days keeps the same 0.22 base loss and the same chill factor; no daily notice warns of expiry or out-of-band temperature.
- **Exact fix:** make the base term continue past the 14-day window with a bounded progressive tail (e.g. extend `hours/336` to a ramp over 14–28 days to a 0.5 cap), and emit a `storage_holding_expired` alert at `elapsedDays > windowDays` naming `hold_produce`/`sell_direct`.
- **Regression pair:**
  - **N:** hold 21 days at 11 °C → `storageLossPct` > 14-day value; `get_observation` emits the holding-expiry alert.
  - **P:** hold 7 days at 11 °C → below window; no alert; decay ≤7-day value.

### F-08 — Medium: pollination changes quantity/value only; harvest recomputes current weather

- **Where:** `src/farmbench/engine/crop-completion-harvest.ts#harvestPollinationValueFactor` (calls `canonicalPollinationFactor` with harvest-day weather); `engine/crop-quality.ts#harvestQualityOverlay` (no grade for pollination).
- **Caller chain:** harvest completion → `harvestPollination` multiplied into `settledValueFactor`.
- **Effect:** The persisted flowering `qualityHistory[].pollinationFactor` is not the settlement input; a stand pollinated well but harvested on a windy/rainy day is re-priced; no grade cap is applied for shortfall.
- **Exact fix:** read the persisted flowering-stage `pollinationFactor` from `stand.qualityHistory` for harvest settlement and apply a grade ceiling for severe shortfall; keep the current-weather computation only as an advisory.
- **Regression pair:**
  - **N:** stand with persisted pollination 0.5 → harvest value reflects 0.5 and grade ceiling `B`; no dependence on harvest-day weather.
  - **P:** stand with 1.0 pollination → harvest value unchanged by a windy harvest day.

### F-09 — Medium: bloom spray does not propagate to a neighbour stand or shared holding

- **Where:** `src/farmbench/engine/crop-completion-harvest.ts#harvestBeeHazardFactor`; `src/farmbench/engine/observe-alerts.ts` `crop:bloom_drift`; `advanceStoredCropQuality`.
- **Effect:** Only the treated stand's value and apiary colonies fall; no neighbour crop stand mutation and no cross-lot holding rot. `binMixingSpoilageShare` is grain/oilseed-only.
- **Exact fix:** (if propagation is in scope) apply a bounded drift-loss factor to neighbouring fields' `cropStand.qualityHistory` from the persisted spray event and hive distance, and a shared-structure rot share for co-located produce lots; model the decay through existing Night passes.
- **Regression pair:**
  - **N:** bloom insecticide on a field adjacent to a pumpkin field and a hive → neighbour stand's `qualityHistory` records a bounded pollination loss; holding store with two pumpkin lots applies a bounded shared rot share.
  - **P:** buffer-distance spray → no neighbour loss; segregated holding → no cross-lot loss.

### F-10 — Medium: missing planting/harvest/holding deadlines for a bare pumpkin field

- **Where:** `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` (iterates `cropIdsForField` = zones/history); `engine/observe-alerts.ts` (no harvest or holding deadline).
- **Effect:** A bare field with no history gets no planting deadline; a mature pumpkin stand gets no Oct 20 deadline; a held lot gets no holding-window deadline.
- **Exact fix:** include catalog crops for a field's rotation plan and add harvest-window and holding-window deadline rows (with `enablingTool` `plant_field` / `harvest_field` / `hold_produce`).
- **Regression pair:**
  - **N:** bare field at day 120 → `planting_window` deadline row for pumpkin; mature stand on Oct 15 → harvest deadline; lot at day 13 of hold → holding deadline.
  - **P:** harvest before deadline removes the row; empty inventory has no holding row.

### F-11 — Medium: `immature` grade branch is unreachable

- **Where:** `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (`immature = !mature && moisture > idealMax`); `src/farmbench/tools/registry-work-order-harvest.ts` (requires `stand.stage === 'mature'`).
- **Effect:** A mature stand always sets `mature = true`, so no `immature` lot is ever created; the 0.20 `GRADE_DISCOUNTS.immature` entry is dead.
- **Exact fix:** either allow harvest at `grain_fill` with an `immature` grade ceiling, or derive `immature` from `gddAccrued < gddTarget * 0.95` and drop the stage-only gate for the branch.
- **Regression pair:**
  - **N:** harvest a stand at 90% GDD → `grade='immature'`, 0.20 discount.
  - **P:** harvest at ≥95% GDD → sound grade, no discount.

### F-12 — Medium: zoned unharvested pumpkin stand escapes the year-boundary marker

- **Where:** `src/farmbench/engine/crop-completion.ts#applyCropStandTick` (writes marker at day 365 Night); `src/farmbench/engine/crop-zones.ts#advanceZoneTick` (no call); `engine/crop-zone-commit.ts` (no call).
- **Effect:** Because opening fields carry strip zones, an unharvested pumpkin stand rolled at day 365 leaves no `unharvested_pumpkin` row and no next-year fitness penalty or alert.
- **Exact fix:** call `writeCarryOverFieldMarker` from the zone year-boundary branch (or roll zone history into field history before `carryOverFieldMarkers`), deduped by `(cropId, yearIndex)`.
- **Regression pair:**
  - **N:** zoned pumpkin left at day 365 → `fieldHistory` has `unharvested_pumpkin`; next-season `unharvestedCarryoverFitnessFactor` < 1; alert present.
  - **P:** zoned pumpkin harvested in-year → yielded row replaces marker; fitness 1.

### F-13 — Low: pumpkin market unit resolves `bu` while lots are `lb`

- **Where:** `src/farmbench/engine/markets.ts#marketPriceUnit` (`DEFAULT_MARKET_PRICE_UNIT='bu'`; `MARKET_PRICE_UNITS` lacks pumpkin); `#marketPriceForLot` (unit equality check).
- **Effect:** `marketPriceForLot` returns 0 for pumpkin lots, and direct-channel capacity keys count pounds as bushels; settlement happens to use raw 4 c/lb.
- **Exact fix:** add `pumpkin: 'lb'` to `MARKET_PRICE_UNITS`, or derive the unit from the catalog base-price unit.
- **Regression pair:**
  - **N:** `marketPriceUnit('pumpkin') === 'lb'`; `marketPriceForLot` returns 4 c/lb; capacity is keyed in lb.
  - **P:** existing grain/oilseed units unchanged.

### F-14 — Low: no pumpkin feed/compost diversion or insurance payout

- **Where:** `src/farmbench/engine/food-safety.ts#disposeRefusedLot` (only disposal/donation); no `diversion` branch for pumpkin.
- **Effect:** A refused pumpkin lot has no lawful feed/compost outlet; only paid disposal or donation (if sound).
- **Exact fix:** add a bounded `diversion: 'feed'|'compost'` settlement branch for pumpkin analogous to `canola_oil` (priced at a failed-lot factor, once-posted).
- **Regression pair:**
  - **N:** refused pumpkin → `dispose` only; no pretense of a feed payout.
  - **P:** sound reject → `diversion='compost'` pays a bounded failed-lot price once and removes the lot.

### F-15 — Low: generic `crop:frost` alert compares a percent field to 0.2

- **Where:** `src/farmbench/engine/observe-alerts.ts` (`(stand.frostDamagePct ?? 0) >= 0.2`, message multiplies by 100); `src/farmbench/engine/agronomy.ts:2011` stores percent (`* 100`).
- **Effect:** A 0.3% frost injury reports "30% frost injury"; severity is mislabelled.
- **Exact fix:** normalise `frostDamagePct` to a 0–1 fraction at write or compare against `20` for a 20% threshold and divide by 100 in the message.
- **Regression pair:**
  - **N:** 0.3% injury → no alert; 25% injury → alert reads "25%".
  - **P:** existing hail alert uses the same corrected scale.

### F-16 — Low: pumpkin cool holding is free

- **Where:** `src/farmbench/tools/registry/storage.ts#hold_produce` (no structure requirement, no ledger posting, no energy charge).
- **Effect:** A producer can hold any pumpkin lot at any temperature for free; `get_storage_status` shows a holding window but no capital or energy cost, so the holding economy is incomplete.
- **Exact fix:** require a qualifying cold/cool structure (or charge a per-lot energy/fan rate) and post a real cost at Night, using the existing structure holding data.
- **Regression pair:**
  - **N:** `hold_produce` without a structure → `PRECONDITION_FAILED` naming the build/lease tool; with a structure, a per-lot energy entry posts.
  - **P:** no-cooling baseline unchanged.
