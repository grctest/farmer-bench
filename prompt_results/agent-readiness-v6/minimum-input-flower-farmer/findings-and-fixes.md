# Findings and fixes — minimum-input flower farmer (v6 re-audit)

All findings are **source-verified** against current `src/farmbench` and the focused `lat.md/` docs, plus root `README.md`/`CHANGELOG.md`. No runtime probe and no test run. Severity rubric: **Critical** (core-loop blocker, state corruption, harness crash, money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

Counts: **Critical 1, High 2, Medium 1, Low 1.**

Run context for every finding: seed N/A, rulesetId N/A, opening scenario N/A (no run executed); horizon 365 days / 4 phases / 1,460 ticks (design constant). Runtime behavior **not re-probed**.

Prior ids MI-04, MI-06, AUD-03, HI-04 are **resolved** (do not re-report open); MI-05 is resolved at its current owner; AUD-02 is only partly resolved and its remaining defect is reported here as MI-12 at the current symbol owner. See the subsection at the end.

---

## MI-10 — Critical — No cooler-free flower path: `flowerCoolingGate` blocks whole-field harvest, `hold_flowers` and every `sell_direct` flower sale

**Finding (source-verified).** The persona's defining cost lever — no paid cooler — is unsupported on the documented flower loop. `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate:435-481` returns `COOLING_REQUIRED` whenever no bunch-denominated structure with positive `bunchCapacity` exists or the structure is unserviceable. It has three live callers that all hard-gate the persona:

1. `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion:1459-1492` — when the gate fails, the whole-field harvest order is returned to `queued` with `pausedReason: COOLING_REQUIRED` and a `COOLING_REQUIRED` notice; the stand is left intact and no lot, cut-labour posting or harvest summary is written.
2. `src/farmbench/tools/registry/storage.ts#holdFlowers:1792-1799` — `manage_storage action='hold_flowers'` refuses with `COOLING_REQUIRED`.
3. `src/farmbench/tools/registry/market-channels.ts#sell_direct:799-814` — every flower lot, including `flower_cull` cull bunches, is refused with `COOLING_REQUIRED` before pricing.

The opening farm has no flower cooler: `src/farmbench/engine/scenario.ts#flowerCoolerStructureTemplate:165-181` is a published template with **no live caller** (grep confirms). Owning one costs `FLOWER_COOLER_CAPITAL_CENTS = 400,000` plus 24 owner hours (`infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC:370-380`) and ~1,100c/day in operating cost posted once per structure/day by `postFlowerCoolerOperatingCost:683-724` (called from `market-system.ts:551`). Meanwhile a genuine no-cooler decay model exists (`flower-quality.ts#NO_COOLER_TEMPERATURE_C/NO_COOLER_RH_PCT:145-146`, `#advanceFlowerQuality:153-209`) but is unreachable through these three gates.

**Impact (Critical).** The narrow enterprise cannot execute its documented core loop without the very capital outlay it exists to avoid. This is a core-loop blocker, not a cosmetic gap. (A zoned-harvest bypass exists and is reported separately as MI-11; relying on a parity hole is not a designed lean tier.)

**Exact fix.**
1. `src/farmbench/engine/flower-contract.ts`: add a published `FLOWER_NO_COOLER_HOLDING` policy (`holdingMode: 'no_cooler'`, temperature/humidity sourced from `flower-quality.ts#NO_COOLER_TEMPERATURE_C`/`#NO_COOLER_RH_PCT`) and a single resolver `resolveFlowerHolding(state, lot?)` returning either a serviceable cooler or an explicit no-cooler mode.
2. `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`: when no serviceable cooler exists and the no-cooler policy is enabled (a state/run-config flag, not a caller argument), return `ok: true` with `holdingMode: 'no_cooler'`, ambient setpoints and `reason: 'ambient holding'`; keep `COOLER_FULL` when a cooler exists but is full.
3. `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion:1459-1549`: stop requeueing on `COOLING_REQUIRED`; stamp the resolved mode + setpoints onto `storageQuality` and mint the lot even in ambient mode, with a notice stating the accelerated decay.
4. `src/farmbench/tools/registry/storage.ts#holdFlowers:1792-1848`: accept the resolved no-cooler mode, write `holdingMode` onto `storageQuality`, and skip cooler capacity when ambient; keep the `COOLING_REQUIRED` refusal only when the policy is disabled.
5. `src/farmbench/tools/registry/market-channels.ts#sell_direct:799-814`: gate on `resolveFlowerHolding` instead of `flowerCoolingGate` so no-cooler lots can settle at their ambient-decayed grade; mirror the same change in `settle_florist_demand`'s outlet parity (MI-11).

**Positive regression scenario.** With no cooler built, `harvest_field` on a flowering `cut_flowers` stand completes in one cycle, mints a positive-quantity bunch lot stamped `holdingMode: 'no_cooler'`, and posts the cut-labour ledger line; `manage_storage action='hold_flowers'` succeeds with ambient setpoints; `sell_direct channel='florist_direct'` settles the lot at the ambient-decayed florist grade with one `crop_sales`/`cash` posting; a second cut works and increments `cutsThisYear`.

**Negative regression scenario.** With no cooler and the no-cooler policy disabled (strict runs), all three paths still refuse with `COOLING_REQUIRED` and an `enablingTool` of `build_structure`/`repair_structure`, and no lot, labour line or cash is minted; with a cooler that is full, `hold_flowers` still returns `COOLER_FULL`; a caller-supplied `holdingMode`/temperature/grade/price cannot manufacture a cooler or upgrade a grade.

---

## MI-11 — High — Zoned flower harvest bypasses the cooler gate; sale outlets disagree (`sell_direct` vs `settle_florist_demand`)

**Finding (source-verified).** `src/farmbench/engine/crop-zones.ts#harvestZone:1229-1458` (the zoned harvest settlement reached from `harvest_field` with `zones[]`/`zoneId` via `crop-zone-commit.ts:1081`) never calls `flowerCoolingGate`. For flowers it stamps `flowerStorageQuality` with `handlingClass: 'ornamental'`, `storageLossPct: 0` and the flower-quality snapshot, but **no** `storageStructureId`, `holdingTempC`, `holdingRhPct` or `holdingMode` (`:1339-1349`), and mints a `...-cutN` lot id (`:1391-1392`). Its cut labour *is* posted (`crop-zone-commit.ts:709-741`), so the only missing element is the holding/cooler contract. Consequences:
- A zoned no-cooler lot is refused by `sell_direct` (`market-channels.ts:799-814`) but saleable through `settle_florist_demand` (`flower-enterprise.ts:470-620`, no `flowerCoolingGate`, no channel premium, no standing, no capacity bucket). Two public outlets enforce different gates for the same lot.
- The whole-field path (`applyFlowerHarvestCompletion`) and the zoned path disagree on the cooler prerequisite, so the agent can silently change rule enforcement by choosing `zones[]` instead of whole-field harvest.

**Impact (High).** Advertised capability/consistency defect and a materially misleading parity hole: the no-cooler strategy is only "supported" through an unadvertised bypass, and the agent cannot rely on sale gates being uniform. It also undercuts MI-10's fix if both paths are not converged.

**Exact fix.**
1. `src/farmbench/engine/crop-zone-commit.ts` (before `harvestZone` at `:1081`) call the same resolver introduced for MI-10 (`resolveFlowerHolding` / `flowerCoolingGate`) for flower zone harvest; on failure queue the zone order with `pausedReason: COOLING_REQUIRED` and emit a `COOLING_REQUIRED` notice, mirroring `crop-completion.ts:1459-1492`.
2. `src/farmbench/engine/crop-zones.ts#harvestZone:1339-1349` stamp the resolved `holdingMode`/setpoints (or `storageStructureId` for a cooler) onto `flowerStorageQuality` so both harvest paths produce the same lot shape.
3. `src/farmbench/tools/registry/diversification.ts#settle_florist_demand` / `flower-enterprise.ts#settleFloristDemand`: route through the same sale-gate helper as `sell_direct` (cooler/ambient mode, buyer standing, capacity) so no outlet is a gate-free back door; if ambient settlement is intended, give it the same disclosed premium basis.

**Positive regression scenario.** A zoned flower harvest with no cooler is either queued with `COOLING_REQUIRED` (strict) or mints a lot with the same ambient/cooler holding stamps as a whole-field cut (policy on); `sell_direct` and `settle_florist_demand` both accept or both refuse that lot under the same state, and both price from the persisted grade.

**Negative regression scenario.** With a serviceable cooler, both whole-field and zoned cuts stamp the cooler id/setpoints and both outlets settle; a caller cannot obtain a sale by switching from `sell_direct` to `settle_florist_demand` when the lot is gated; a failed-cooler lot settles at `cull` in both outlets.

---

## MI-12 — High — Flower flowering-heat grade branch is dead at the live harvest call site (AUD-02, current owner)

**Finding (source-verified).** Current source *does* have flower heat rules: `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES:657-674` defines bands for `cut_flowers` (30 °C) and `sunflower_flowers` (32 °C), and `src/farmbench/engine/crop-zones.ts#floweringHeatGroup:1776-1778` returns a flower heat group. `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade:56-80` applies a `heatLossPct` from `FLOWERING_HEAT_RULES[input.cropId]` when `input.floweringHotDays >= minimumHotDays`. However, the **only** production caller of `evaluateFlowerQuality`/`flowerHarvestGrade` is `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay:920-932`, and its call omits `floweringHotDays` entirely (it passes cumulativeQuality, infection, hail, frost, water stress and delayed days). `harvestQualityOverlay`'s stand `Pick` type (`:857-870`) does not even include `floweringHotDays`. Grep of all `evaluateFlowerQuality` callers confirms there is no other settlement path. Stand `floweringHotDays` is persisted (`phenology.ts:267`, `agronomy.ts:1860-1973`) and exposed in `get_field_status` (`observability.ts:712`), but no grade path consumes it. The advertised "flowering hot days lower florist grade through the same agronomy path" (`lat.md/flowers.md:39`) is therefore dead for grade (the separate heat-kill path still works via `crop-kill-gates.ts`).

**Impact (High).** Advertised capability dead / materially misleading: a documented quality lever that a low-input, unshaded flower stand is especially exposed to never moves grade or realized price. This is the still-open residue of AUD-02 at its current owner; the prior "no flower heat branch" premise is false in current source, so it is not re-reported as that original finding.

**Exact fix.**
1. `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`: add `floweringHotDays` to the stand `Pick` type (`:857-870`) and pass `floweringHotDays: input.stand.floweringHotDays ?? 0` into `evaluateFlowerQuality` (`:921-932`). This fixes both whole-field (`crop-completion.ts`) and zoned (`crop-zone-commit.ts:1030-1046`) paths because both call this overlay.
2. Ensure the zoned path's `flowerGrade`/`flowerQuality` come from that overlay result, not a caller-supplied `flowerGrade` (`crop-zones.ts:1295-1308`, `crop-zone-commit.ts:1112-1117`); reject a caller grade that disagrees with the overlay.
3. Add a `floweringHotDays` disclosure to `get_field_status`/flower enterprise observation so the agent can see the priced hot days, not just the persisted counter.

**Positive regression scenario.** With a cut-flower stand at `flowering` carrying 2 hot days above 30 °C, `evaluateFlowerQuality` receives `floweringHotDays: 2` and `flowerHarvestGrade` applies the band's mean loss, lowering the grade (e.g. florist_a → florist_b) relative to an identical cool stand; `settledLotPriceCents` charges the corresponding haircut. Both whole-field and zoned harvests produce the same grade for the same stand.

**Negative regression scenario.** With zero hot days or a non-flowering stage, grade is unchanged from today's result; a non-flower crop never uses the flower band; a caller-supplied `floweringHotDays` argument on `harvest_field` cannot change the grade because the value is read from persisted stand state.

---

## MI-13 — Medium — Solo owner-only hand-cut is blocked; an employed hand plus cut gloves is an unadvertised prerequisite

**Finding (source-verified).** `src/farmbench/engine/labor.ts#postFlowerCutLabour:277-318` refuses a cut when the bound `workerId` is absent or not employed (`WORKER_NOT_EMPLOYED`, enabling `hire_worker`) and when `cut_gloves` PPE is missing (`PPE_REQUIRED`, enabling `buy_ppe`). `src/farmbench/engine/crop-completion.ts:1509-1518` grants an `ownerCrewFallback` only when `cutLabour.code === 'WORKER_NOT_EMPLOYED'` **and** `order.operatorId` is null **and** `crewEmployed` is true **and** PPE is stocked. `crewEmployed` is `(state.labour?.workers ?? []).some(w => w.employed)`. Therefore a farm with zero employed hands cannot harvest flowers at all, even with the owner available and PPE on hand; the persona must hire at least one worker (cash cost) to exercise its "hand labor" path. Owner hours themselves are unpriced (`labor.ts:513`).

**Impact (Medium).** Hidden state / material agent friction on the persona's defining low-cash approach: an unavoidable hired-hand prerequisite is not advertised by `get_profit_levers` or the flower enterprise observation (`flowerEnterpriseObservation.enablingTools` lists only storage/sale tools). It does not corrupt state or mint money, so Medium.

**Exact fix.**
1. `src/farmbench/engine/labor.ts#postFlowerCutLabour`: add an owner-cut branch when no employed worker is bound — charge `flowerCutHoursForAcres` against owner wellbeing/owner-hour cap (`scheduler/capacity.ts#ownerHoursForState`), enforce PPE and fatigue, and post the published acre-rate `labor`/`cash` line via `postLedgerEntry` once per `flowerCutPostingKey`; keep the hired-worker branch unchanged.
2. `src/farmbench/engine/crop-completion.ts:1509-1518`: allow the fallback when `crewEmployed` is false if the owner-capacity branch succeeds; keep the refusal when capacity or PPE fails.
3. `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation` and `get_profit_levers`: disclose the owner-cut prerequisite (`hire_worker` OR owner hours + `buy_ppe`) so the agent sees the real cash choice before the cut.

**Positive regression scenario.** On a no-employee farm with `cut_gloves` stocked and owner hours available, `harvest_field` on a flowering cut-flower stand completes, posts exactly one 48,000c/ac `labor`/`cash` line, records owner hours/fatigue, and mints the lot; a second cut on the same day is refused `OPERATOR_EXHAUSTED` when the daily cap is exceeded.

**Negative regression scenario.** With no PPE, the cut is refused `PPE_REQUIRED` (enabling `buy_ppe`); with an exhausted owner and no hand, refused `OPERATOR_EXHAUSTED`; with an employed hand bound, the existing hired-worker posting path is used unchanged and the owner branch does not double-post.

---

## MI-14 — Low — No low-input flower preset/strategy driver and no discoverable lean/no-cooler tier

**Finding (source-verified; docs/guidance drift).** `lat.md/flowers.md` documents a complete flower enterprise (cooler build, holding, cull disposal, florist settlement) and `CHANGELOG.md:147` records its introduction, but there is no first-class low-input flower preset or strategy driver and no lean/no-cooler holding tier. `get_profit_levers` (`profit-levers.ts:31-76`) returns generic levers only; no lever names "direct-seed cheapest flower seed", "skip plugs/spray/fertilizer", or "ambient holding". `flowerEnterpriseObservation.enablingTools` (`flower-enterprise.ts:966`) points only at `manage_storage action=hold_flowers` and `sell_direct`, both cooler-gated (MI-10). `scenario.ts#flowerCoolerStructureTemplate` has no live caller, so no scenario presents the persona's path. This is a localized discoverability/guidance gap, not a settlement defect.

**Impact (Low).** An agent reading the docs and tools would reasonably conclude that every flower path requires a cooler and that there is no cost-minimizing tier, understating the strategy the benchmark claims to support. No state corruption or money mint.

**Exact fix (no source settlement change required).**
1. Add a low-input flower strategy/preset (direct seed `seed-cut_flowers`, no spray/fert work orders, hand cut, ambient holding, `florist_direct`/`flower_cull` outlets) to the strategy driver registry (`src/farmbench/runner/scenario-library.ts` / `lifecycle-drivers-*`) and a matching read-side lever in `src/farmbench/engine/profit-opportunities.ts` so `get_profit_levers` can surface it.
2. Extend `flowerEnterpriseObservation.enablingTools` to name the ambient-holding path once MI-10 lands.
3. Update `lat.md/flowers.md` "Cooler capacity" and "Quality, storage, and postharvest" to describe the lean tier as a first-class option with its disclosed decay/settlement tradeoff.

**Positive regression scenario.** `get_profit_levers focus=cut_flowers` lists a low-input lever whose prerequisites are `order_input`, `plant_field`, `start_work_order operation=weed`, `harvest_field`/zoned cut and `sell_direct`, and `get_flower_enterprise` names ambient holding as an enabling tool.

**Negative regression scenario.** With the premium/cooler tier selected, no low-input lever is advertised and the cooler-gated path is unchanged; docs and tools agree on which outlets require a cooler.

---

## Resolved since prior audit (do not re-report open)

- **MI-04 (resolved).** Per-cut labour posts a real `labor`/`cash` line in `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion:1684-1721` (and hired wages accrue in `labor.ts#postFlowerCutLabour:253-361`). Confirmed at current symbols; not open.
- **MI-06 (resolved).** `flower_cull` admits cull bunches: `catalog/data/markets/markets.json` `flower_cull.accepted_grades = ['cull']`, enforced by `market-channels.ts#gradeAccepted:669-681` via `isCullChannel`.
- **AUD-03 (resolved).** `buyerStandingBlock` runs before pricing in `market-channels.ts#sell_direct:490-501`.
- **HI-04 (resolved).** Both flower ids are in `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS:51-66`.
- **MI-05 (resolved at current owner).** `holdFlowers` does not literally stamp a `holdingMode` field, but `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality:1302-1312` derives the mode from the lot's cooler link, making the ambient `no_cooler` branch reachable for unheld lots; the intended effect exists. Not re-reported open.
- **AUD-02 (partly resolved; residue re-reported as MI-12).** The flower heat branch now exists in `FLOWERING_HEAT_RULES` (`timing-curves.ts:657-674`) and `floweringHeatGroup` (`crop-zones.ts:1776-1778`); the prior "no flower heat branch" premise is false in current source. The still-open defect is the missing `floweringHotDays` argument at the live harvest call site, reported as MI-12 at `crop-quality.ts#harvestQualityOverlay` rather than as the old finding id.
