# Findings and fixes — minimum-input flower farmer

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.
Counts: Critical 0 · High 0 · Medium 3 · Low 3 (enhanced: Medium 4 · Low 3 after NEW-01).

---

## MI-01 (Medium, source-verified) — No lean / no-cooler holding action
- **File/symbol:** `src/farmbench/tools/registry/storage.ts#holdFlowers:1317-1323`; gate `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`.
- **Why:** the frugal persona wants minimal or no cooler, but `hold_flowers` refuses without a serviceable cooler. `advanceFlowerQuality` already supports a `no_cooler` mode (`flower-quality.ts:160-176`, `NO_COOLER_TEMPERATURE_C`, `NO_COOLER_RH_PCT`), but nothing in the tool surface selects it. The lean path is unreachable.
- **Exact fix:** add a `hold_flowers` branch (or `holdingMode` argument) that sets `holdingMode: 'no_cooler'` and skips `flowerCoolingGate` when the lot is a bunch lot, relying on accelerated decay; keep `COOLER_FULL` only for cooler-held lots.
- **Positive regression:** a bunch lot can be held with `holdingMode: no_cooler` and decays faster at 24 C / 55% RH.
- **Negative regression:** a cooler-held lot still uses 3.5 C / 92.5% RH and cooler capacity.
- **Re-verified:** `storage.ts:1317-1324` refuses via `flowerCoolingGate`; `flower-quality.ts:145-146,160-176` supports `holdingMode: 'no_cooler'` (24 C / 55% RH) but no tool sets it (source-verified).

## MI-02 (Medium, source-verified) — First cut is blocked until a cooler is built
- **File/symbol:** `src/farmbench/engine/crop-completion.ts:1445-1477`.
- **Why:** harvest queues the work order when `flowerCoolingGate` fails, so the shoestring farmer cannot realize any cash without first spending `FLOWER_COOLER_CAPITAL_CENTS` (400,000c). That defeats cost minimization.
- **Exact fix:** permit settlement with `holdingMode: no_cooler` and accelerated vase-life loss, or publish the cooler as a mandatory establishment cost in the crop guide.
- **Positive regression:** a no-cooler cut mints a lot flagged no_cooler.
- **Negative regression:** a cull-bound bunch can still be sold to `flower_cull` without a cooler.
- **Re-verified:** `crop-completion.ts:1445-1477` queues the work order with `COOLING_REQUIRED` when `flowerCoolingGate` fails; `infrastructure-assets.ts:344` prices the cooler at 400,000c (source-verified). Note: because the gate is at harvest settlement, the negative regression is only reachable if a cull bunch already exists (e.g. graded from a previous lot) - no cut can mint one without a cooler.

## MI-03 (Medium, source-verified) — No flower-calibrated response to withheld inputs
- **File/symbol:** `src/farmbench/engine/agronomy.ts#fieldPestQuality`, `#createAgronomySystem`; `src/farmbench/engine/phenology.ts#dailyQualityProduct`.
- **Why:** skipping spray/fertilizer leaves only generic pest/quality pressure. There is no flower-specific grade/price response, so the "low inputs → lower grade but lower cost" trade-off is not demonstrably modeled, only assumed.
- **Exact fix:** add flower-specific input-response factors feeding `flowerHarvestGrade` (e.g. nutrient stress and untreated sclerotinia pressure terms) in `crop-quality.ts`/`agronomy.ts`.
- **Positive regression:** a no-spray flower stand grades lower than an identical sprayed stand.
- **Negative regression:** a fully tended stand is unchanged.
- **Re-verified:** `agronomy.ts:984-1071` (`fieldPestQuality`) is generic pressure/spray reset; `phenology.ts:740-778` (`dailyQualityProduct`) has no flower branch; `CROP_STRESS_WEIGHTS` (`phenology.ts:792-813`) only weights the generic categories (source-verified).

## MI-04 (Low, source-verified) — `holdFlowers` never persists `holdingMode`
- **File/symbol:** `storage.ts#holdFlowers:1348-1390`; consumer `crop-quality.ts:1259-1264`.
- **Why:** MI-05 is only half-resolved: Night re-derives holding mode from cooler condition because no field is written.
- **Exact fix:** persist `holdingMode` on `storageQuality` and prefer it in `advanceFlowerQuality`.
- **Positive regression:** readout reports the mode actually used.
- **Negative regression:** a failed cooler still forces no-cooler decay.
- **Re-verified:** `storage.ts:1347-1368` writes `holdingTempC`/`holdingRhPct` but no `holdingMode`; `crop-quality.ts:1253-1264` re-derives it from `storageStructureId` + cooler condition (source-verified).
- **Improved fix:** derive the mode from the structure link first. A lot with no `storageStructureId` but stamped holding temperatures currently reads as `cooler` mode inside `advanceFlowerQuality` (`flower-quality.ts:160-163`), so persisting only `holdingMode` leaves the unlinked-lot case ambiguous. Regression: a lot with stamped setpoints but no structure decays in `no_cooler` mode; a linked working cooler keeps `cooler`.

## MI-05 (Low, source-verified) — No flower NAV line for margin comparison
- **File/symbol:** `src/farmbench/engine/state/nav.ts#detailedNavSync` → `scoring.ts#computeDetailedNav`.
- **Why:** without a flowers slice, the low-input and high-input strategies cannot be compared from NAV.
- **Exact fix:** add a flower slice keyed off `isFlowerLot`.
- **Positive regression:** held bunch lots appear once in the flowers slice.
- **Negative regression:** grain lots do not.
- **Re-verified:** `nav.ts:78-80` delegates to `computeDetailedNav` (`scoring.ts:1647-1662`), whose breakdown has only zone/lot/head lines - no flower slice (source-verified).

## MI-06 (Low, source-verified) — Cut labour fallback charges cash
- **File/symbol:** `src/farmbench/engine/crop-completion.ts:1605-1626`.
- **Why:** when no worker/PPE/shift capacity exists, a synthetic labor/cash line is posted instead of surfacing the shortfall.
- **Exact fix:** queue or reject with an enabling tool.
- **Positive regression:** no worker → queued, no charge.
- **Negative regression:** employed worker → exactly one labour line.
- **Re-verified:** `crop-completion.ts:1595-1626` posts a `labor`/`cash` line whenever `cutLabour.posting` is absent and `cutLabourCents > 0` (source-verified).

## New findings (enhancement pass)

## NEW-01 (Medium, source-verified) — Harvest stamps cooler holding without a structure link or capacity check
- **File/symbol:** `src/farmbench/engine/crop-completion.ts:1479-1486,1548-1550`; `src/farmbench/engine/crop-quality.ts:1253-1284`; `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate:480-522`, `#flowerCoolerLoadBunches:375-389`; `src/farmbench/tools/registry/storage.ts:1325-1336`.
- **Why:** harvest only checks that some flower cooler exists (`cooling.ok`) and then writes `holdingTempC`/`holdingRhPct` into the lot's `storageQuality` without setting `storageStructureId`. Cooler capacity is enforced only by `hold_flowers` (`storage.ts:1326-1331`; `observe-alerts.ts:2305` only reads it for an alert), and `flowerCoolerLoadBunches` counts only lots linked by `storageStructureId`. Night decay therefore treats every harvested lot as cooler-held (because a holding temperature is present, `flower-quality.ts:160-163`) while it consumes no cooler capacity - the 2,400-bunch cooler limit can be exceeded indefinitely, and a lot can be "cold-held" without occupying the structure.
- **Exact fix:** at harvest, run `flowerCoolerCapacityGate` for the cut's bunches and set `storageStructureId` on the minted lot (or queue the order with `COOLER_FULL` when it does not fit); derive Night holding mode from the structure link, not from the presence of stamped temperatures.
- **Positive regression:** a 3,000-bunch cut against a 2,400-bunch cooler queues with `COOLER_FULL` (or mints a `no_cooler` lot), and a 1,000-bunch cut is linked to the structure and counted in `flowerCoolerLoadBunches`.
- **Negative regression:** a cooler-held lot still decays at 3.5 C / 92.5% RH; a cull-bound lot with no cooler decays at 24 C / 55% RH.

---

## Confirmed resolved (not re-reported as open)
- **MI-04 (labour ledger) [historical ID - collides with open MI-04 above; this is the earlier audit's numbering]:** per-cut labour posts via `postFlowerCutLabour` (`labor.ts:233`).
- **MI-06 (cull outlet) [historical ID - collides with open MI-06 above]:** `flower_cull` accepts cull bunches (`markets.json:117-132`).
- **AUD-03 (standing):** `buyer-standing.ts#buyerStandingBlock`.
- **HI-04 (transplants):** `TRANSPLANT_CROPS` carries both flower ids (`transplants.ts:51-60`).
- **AUD-02:** flower heat rule and branch now exist (`timing-curves.ts:682-695`, `crop-zones.ts:1507-1509`).

## Enhancement pass summary

- MI-01 - Confirmed (Medium).
- MI-02 - Confirmed (Medium); note added that the cull negative regression needs a pre-existing lot.
- MI-03 - Confirmed (Medium).
- MI-04 - Confirmed (Low); fix improved for unlinked lots; resolved-list ID collision annotated.
- MI-05 - Confirmed (Low).
- MI-06 - Confirmed (Low); resolved-list ID collision annotated.
- NEW-01 - New (Medium).
- Counts: confirmed 6, corrected 0, invalidated 0, new 1.
