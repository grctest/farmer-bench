# Findings and fixes — sugar-beet grower

Source-first, current-tree findings. Every finding is **source-verified** unless labeled
otherwise; no runtime probe was run. Severity: Critical (core-loop blocker / state
corruption / money mint / harness crash), High (advertised capability dead or
materially misleading / economically exploitable / major compliance gap), Medium
(partial mechanic, hidden state, material agent friction), Low (localized schema,
document or helper drift). Prior audits were consulted only to preserve IDs: RC8b/NEW-5
in `agent-readiness-v4/root-crop-storage-farmer` (historical, H).

| ID | Severity | Status | Prior ID |
|---|---|---|---|
| SB-01 | High | open (new) | — |
| SB-02 | High | open (new) | RC4-adjacent (H) |
| SB-03 | High | open (new) | RC8b-adjacent (H) |
| SB-04 | Medium | open (new) | RC5-adjacent (H) |
| SB-05 | Medium | open (new) | — |
| SB-06 | Medium | open (new) | — |
| SB-07 | Medium | open (new) | — |
| SB-08 | Low | open (new) | — |
| SB-09 | Medium | open (new) | — |
| SB-10 | Medium | open (partial) | NEW-5 (H) |
| SB-11 | Medium | open (new) | — |

---

## SB-01 — High — Sugar-beet quality is invisible to the agent

**Finding.** `sugarBeetQuality` (`src/farmbench/engine/crop-quality.ts:140-175`) computes
sugar 11–21%, tare 4–20%, US No.1/2/sample and a 0.75–1.2 value factor, but nothing in
the public read surface publishes them. `get_field_status`
(`src/farmbench/tools/registry/observability.ts:182-375`) exposes generic
moisture/stress/stage fields only; `get_crop_guide`
(`observability.ts:774-879`) returns a hard-coded grain stage ladder
(`flowering`, `grain_fill`) with no root-bulking stage; `get_quality_schedule`
(`src/farmbench/tools/registry/quotes.ts:315-339`) publishes grain grade discounts and
test weight; `get_field_harvest_outlook` (`quotes.ts:937-992`) publishes moisture/test
weight. An agent cannot see a sucrose trajectory or tare before booking the lifter.

**Fix.** In `src/farmbench/tools/registry/observability.ts#getFieldStatus` and
`#getCropGuide`, call `sugarBeetQuality` with the field's `cumulativeQuality`,
`soil.nitrogenKgHa`, `soilWaterFraction(field)` and `harvestDelayDays`-style delay for
standing sugar-beet fields; add `sugarContentPct`, `tarePct`, `grade`, `valueFactor`
to the row and a `root_bulking` stage to the guide's sugar-beet bulletin. In
`src/farmbench/tools/registry/quotes.ts#getQualitySchedule`, publish the sugar/tare
bands and value-factor formula when `cropId === 'sugar_beet'`.

- **Positive regression:** plant `sugar_beet`, advance to vegetative, call
  `get_field_status`; row shows `sugarContentPct ≈ 16.5`, `tarePct ≈ 6`, `grade:
  'US No. 1'`, and `get_crop_guide` lists `root_bulking`.
- **Negative regression:** a corn field returns no sugar/tare fields (unchanged);
  a high-N/wet/overdue beet field shows lower sugar, higher tare and a downgraded grade.

---

## SB-02 — High — `beet_defoliator_lifter` is not a hard binding requirement

**Finding.** The catalog implement carries `kind: 'specialist'`,
`crop_scope: ['sugar_beet']`, `capabilities: ['harvest']`
(`src/farmbench/catalog/data/equipment.json:773-792`). But
`src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict:202-217`
only rejects when the catalog contains **no** scoped implement:
`!machines.some((entry) => harvestImplementCoversCrop(entry, cropId))`. `machines` is
the full catalog, not the owned fleet. The bound-implement branch (`:122-140`) rejects
only when the bound implement lacks `harvest` and no owned machine has `harvest`.
`src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding:803-850`
enforces `crop_scope` only when a `headerId` argument is explicitly supplied. Result: a
generic combine with `harvest` capability and no bound header can lift sugar beets.

**Fix.** In `machineCapabilityVerdict`, require a `state.machinery.machines`-owned
implement (or an explicitly bound `headerId`) that satisfies
`harvestImplementCoversCrop` when `order.effectData.kind === 'harvest_crop'` and
`cropId === 'sugar_beet'` (or any root crop); in `resolveMachineBinding`, treat an
unbound root-crop harvest with no owned scoped implement as
`IMPLEMENT_INCOMPATIBLE`. Keep the catalog-wide check as a fallback only for direct
engine callers with no catalog.

- **Positive regression:** `harvest_field` for sugar_beet with the owned
  `beet_defoliator_lifter` bound activates; a wrong generic header returns
  `IMPLEMENT_INCOMPATIBLE`.
- **Negative regression:** harvesting sugar_beet with an unscoped generic combine and
  no owned lifter is refused with `IMPLEMENT_INCOMPATIBLE` and an enabling tool to
  `buy_machine`/`hire_contractor`; potato harvest with a beet lifter is also refused.

---

## SB-03 — High — Clamp rot is condition-blind; sucrose/tare do not decay

**Finding.** `sugarBeetStorability` (`crop-quality.ts:251-275`) and `rootHoldingDays`
(`:178-186`) are live and publish a 10–30 day clamp window. Nightly decay in
`advanceStoredCropQuality` (`:465-511`) applies one storability-derived exponential
`monthlyLoss` and a generic grade regrade (`regradedRootGrade`,
`application-constraints.ts:1376-1393`). It has no temperature, humidity or frost
input and never changes `sugarContentPct`/`tarePct` on the lot. `store_root_crop`
(`src/farmbench/tools/registry/storage.ts:1458-1500`) echoes
`safe_storage_temperature_c`/`humidity` (null for sugar_beet in
`grain-handling.json:195-196`) and `handling_notes` that merely say frost protection
is required. There is no state-backed frost-protection action for the clamp.

**Fix.** Extend `InventoryLotState.storageQuality` with a clamp condition
(`protected | warm | wet | frozen`) set from `store_root_crop` arguments and/or
`armFrostProtection` (`src/farmbench/engine/water-operations.ts#armFrostProtection`).
In `advanceStoredCropQuality`, scale `monthlyLoss` by condition and decrement
`sugarContentPct` / increment `tarePct` with elapsed days, then regrade from the
updated sugar/tare via `sugarBeetQuality` so the value factor moves with rot.

- **Positive regression:** two identical 20-day lots, one protected and one frozen or
  wet, show different `storageLossPct`, sugar%, tare% and grade; the degraded lot
  earns less at `sell_spot`.
- **Negative regression:** a protected lot held 10–30 days within band keeps
  `US No. 1` and a stable value factor; a non-root lot is unaffected (bit-identical).

---

## SB-04 — Medium — Post-beet plow is a warning, not a mandatory next-season gate

**Finding.** Harvest sets `plowRequiredNext` for sugar_beet
(`src/farmbench/engine/crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS:149-152`, set at
`:1293-1295`). The next planting only pushes a `plow_required` warning
(`src/farmbench/tools/registry-work-order-planting.ts:140-142`) and applies a 15%
`plowPenaltyFactor` (`crop-completion.ts:576`). A `till` pass clears the flag
(`crop-operations.ts:1145-1158`), but nothing requires it.

**Fix.** In `createPlantingWorkOrder`/activation, reject a sugar-beet (or potato)
planting on a field with `plowRequiredNext === true` unless a completed `till` work
order for that field exists in the current season; keep the 0.85 penalty as
post-hoc enforcement for legacy direct-engine callers.

- **Positive:** completing a till order clears the flag and planting proceeds at full
  stand health.
- **Negative:** planting the year after beets without a plow returns a specific
  `PLOW_REQUIRED` code with `enablingTool: 'till_field'` instead of silently paying.

---

## SB-05 — Medium — Specialty/root memberships are not live prerequisites

**Finding.** `isSpecialtyCrop`/`SPECIALTY_CROP_IDS`
(`src/farmbench/catalog/crops.ts:153,173-174`) have no callers; the `root_crop` flag is
validated at `src/farmbench/catalog/loader.ts:430-433` but never gates gameplay. Root
behavior instead keys off `grainHandling.profiles[].handling_class === 'root'` in
`store_root_crop` (`storage.ts:1348-1357`). Only `CONTRACT_GATED_CROPS` is live
(`crop-completion.ts:952`).

**Fix.** Consume `isSpecialtyCrop(crop.id)` and the `root_crop` flag in the harvest /
storage tool gate and in `get_crop_guide`, or delete them from the catalog contract if
they are intentionally metadata-only.

- **Positive:** `get_crop_guide('sugar_beet')` marks specialty + root contract terms;
  `store_root_crop` rejects a non-root-flagged crop even if a profile exists.
- **Negative:** a grain crop cannot satisfy the root-storage prerequisite.

---

## SB-06 — Medium — Soil-temp gate drift and missing sugar-beet replant path

**Finding.** `PLANTING_SLOPES.sugar_beet.minSoilTempC = 5`
(`timing-curves.ts:91-98`) while the persona/prompt advertises a 4 °C gate (catalog
GDD base is 4.4 °C). `germinationFactor` uses this value
(`crop-completion.ts:523-530`). The calibrated tiers
(`calibratedPlantingCropForCrop:304-312`) exclude sugar beets, so only the legacy
slope applies. `REPLANT_TRIGGERS` (`:397-408`) contains corn/soybean only, so
`replantTriggered` (`:425`) throws for sugar_beet and there is no population-based
replant economics for a crust-killed beet stand.

**Fix.** Set `minSoilTempC` to 4 (or document 5 as authoritative and correct the
docs), add a sugar-beet calibrated tier keyed to the Apr 1–20 optimum, and add a
sugar-beet `REPLANT_TRIGGERS` row tied to the 55,000 seeds/ac / 0.65 stand target so a
crust-killed stand produces a rebinding replant work order.

- **Positive:** planting at 4 °C soil passes; a crust-killed early stand emits a
  replant work order that rebinds seed, labour and a machine.
- **Negative:** 3 °C cold seedbed returns a cold/stand-kill outcome; refuse to replant
  past the final-planting deadline.

---

## SB-07 — Medium — Harvest calendar window unenforced; frost gate not forward-looking

**Finding.** The catalog harvest window is Sep 20–Nov 15 (`sugar_beet.json:45-58`),
but `createHarvestWorkOrder` enforces only `stage === 'mature'` and a frost override
(`registry-work-order-harvest.ts:65-71,236-273`). The frost gate's fallback forecast is
`dailyWeather(seed, state.clock.day).tMinC` (`:246`), i.e. today's weather, not a
forward forecast; `frostHarvestGate` (`weather.ts:1203`) accepts a caller
`forecastMinC`. A forecast freeze before completion therefore cannot change the
decision from published state alone.

**Fix.** Call `cropCalendarWindow(crop.harvest.window)` in `createHarvestWorkOrder`
and publish the window in `get_crop_guide`; derive `forecastMinC` from
`forecastWeatherWithConfidence` (`weather.ts#forecastWeatherWithConfidence`) over the
remaining harvest horizon and surface a `FROST_BEFORE_COMPLETION` alert with the
enabling tool.

- **Positive:** a mature beet field inside Sep 20–Nov 15 with a no-frost forecast
  harvests with `frostQualityRisk = 0`.
- **Negative:** harvesting before Sep 20 or after Nov 15, or with a forecast hard
  freeze, is refused or requires an explicit override that lowers the grade.

---

## SB-08 — Low — Dead helpers and legacy lookups

**Finding.** `crustingStandFactor` (`timing-curves.ts#crustingStandFactor:194`) has no
callers; `elevatorSettlementCents` (`elevator.ts`) is re-exported publicly but has no
internal caller (the live grade path is `gradeDiscountFromPriceCents`,
`market-sale-paths.ts:48`); `isSpecialtyCrop` is dead (SB-05).

**Fix.** Either wire these to the live crop-quality/settlement path or remove them from
the public surface and note them as advisory-only in `lat.md/catalog-domains.md`.

- **Positive:** a `get_quality_schedule` call shows a single authoritative grade table
  used by both elevator and spot settlement.
- **Negative:** removing a helper does not change any live settlement hash.

---

## SB-09 — Medium — Seed-count metadata contradicts the 55,000 seeds/ac rate

**Finding.** `SEED_COUNT_ROWS` has `seedCountRow('sugar_beet', 25_000)`
(`src/farmbench/catalog/seed-populations.ts:76`) while the crop catalog publishes
55,000 seeds/ac (`sugar_beet.json:33-38`). It is harmless today because
`seedRateSeedsPerAcre` returns the `seeds/ac` rate directly (`:190`), but any
re-expression in lb/ac or bu/ac would resolve against the wrong 25k metadata row and
fail the 30k–100k acceptance band (`:151-155`).

**Fix.** Change the row to 55,000 (with a matching seeds-per-pound derivation) or add a
catalog lint rule that rejects a seed-count row disagreeing with a `seeds/ac` crop
rate.

- **Positive:** `seedPopulationForCrop(sugar_beet)` yields 55,000 planted / 35,750
  final stand for both unit forms.
- **Negative:** a 55k `seeds/ac` rate and a 55k metadata row produce identical
  population under either unit.

---

## SB-10 — Medium — Sugar-beet economics are not verified

**Finding.** No crop-scoped fixed-seed 365-day sugar-beet result exists. The committed
reference is whole-farm and profitable only on seed 3; seeds 1–2 are unprofitable
(`README.md:3-5`, committed-artifact). The 8.5M¢ lifter, clamp capital, 0.8 contract
fallback and N/seed costs all move state, but no published evidence isolates crop
profitability, and no runtime probe was performed here.

**Fix.** Add a fixed-seed sugar-beet lifecycle driver / counterfactual lane using the
existing `runLensCounterfactual` harness (`src/farmbench/runner/scenario-library.ts`)
on profitable seed 3, with careful-vs-control arms for quality grade, clamp condition,
contract signed vs fallback, and replant; publish the paired NAV/cash deltas.

- **Positive:** a seed-3 beet-only run reaches terminal state with a published NAV
  delta showing grade/clamp/contract each move cash.
- **Negative:** a losing seed is not used to grade a lens; no lane claims profitability
  without a recomputed floor.

---

## SB-11 — Medium — Coop contract fallback haircut is silent

**Finding.** `contractSettlementMode` (`timing-curves.ts:813`) returns `spot_fallback`
for contract-gated crops without an open contract, and harvest applies
`CONTRACT_FALLBACK_FACTOR = 0.8` (`crop-completion.ts:952-955,1141`) to the lot's book
value. The harvest report does not record the factor, and no observation or alert
tells the agent that a 20% haircut was applied or that a coop forward contract
(`markets.json:32-40`, signed via `markets.ts:382-394`) would restore full value.

**Fix.** Add `contractSettlementMode`/`contractFactor` to the lot `harvestReport` and
emit a notice with `enablingTool` pointing at the forward-contract tool when a
contract-gated crop is harvested without an open contract.

- **Positive:** harvesting beets with a signed coop contract reports `contractFactor: 1`
  and full settled value.
- **Negative:** harvesting without a contract emits a `CONTRACT_FALLBACK_APPLIED`
  notice with the 0.8 factor and the enabling tool; no cash is minted above the
  graded market quote.
