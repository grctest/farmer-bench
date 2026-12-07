# Findings and fixes — minimum-input flower farmer

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.
Counts: Critical 0 · High 0 · Medium 3 · Low 3.

---

## MI-01 (Medium, source-verified) — No lean / no-cooler holding action
- **File/symbol:** `src/farmbench/tools/registry/storage.ts#holdFlowers:1317-1323`; gate `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`.
- **Why:** the frugal persona wants minimal or no cooler, but `hold_flowers` refuses without a serviceable cooler. `advanceFlowerQuality` already supports a `no_cooler` mode (`flower-quality.ts:160-176`, `NO_COOLER_TEMPERATURE_C`, `NO_COOLER_RH_PCT`), but nothing in the tool surface selects it. The lean path is unreachable.
- **Exact fix:** add a `hold_flowers` branch (or `holdingMode` argument) that sets `holdingMode: 'no_cooler'` and skips `flowerCoolingGate` when the lot is a bunch lot, relying on accelerated decay; keep `COOLER_FULL` only for cooler-held lots.
- **Positive regression:** a bunch lot can be held with `holdingMode: no_cooler` and decays faster at 24 C / 55% RH.
- **Negative regression:** a cooler-held lot still uses 3.5 C / 92.5% RH and cooler capacity.

## MI-02 (Medium, source-verified) — First cut is blocked until a cooler is built
- **File/symbol:** `src/farmbench/engine/crop-completion.ts:1445-1477`.
- **Why:** harvest queues the work order when `flowerCoolingGate` fails, so the shoestring farmer cannot realize any cash without first spending `FLOWER_COOLER_CAPITAL_CENTS` (400,000c). That defeats cost minimization.
- **Exact fix:** permit settlement with `holdingMode: no_cooler` and accelerated vase-life loss, or publish the cooler as a mandatory establishment cost in the crop guide.
- **Positive regression:** a no-cooler cut mints a lot flagged no_cooler.
- **Negative regression:** a cull-bound bunch can still be sold to `flower_cull` without a cooler.

## MI-03 (Medium, source-verified) — No flower-calibrated response to withheld inputs
- **File/symbol:** `src/farmbench/engine/agronomy.ts#fieldPestQuality`, `#createAgronomySystem`; `src/farmbench/engine/phenology.ts#dailyQualityProduct`.
- **Why:** skipping spray/fertilizer leaves only generic pest/quality pressure. There is no flower-specific grade/price response, so the "low inputs → lower grade but lower cost" trade-off is not demonstrably modeled, only assumed.
- **Exact fix:** add flower-specific input-response factors feeding `flowerHarvestGrade` (e.g. nutrient stress and untreated sclerotinia pressure terms) in `crop-quality.ts`/`agronomy.ts`.
- **Positive regression:** a no-spray flower stand grades lower than an identical sprayed stand.
- **Negative regression:** a fully tended stand is unchanged.

## MI-04 (Low, source-verified) — `holdFlowers` never persists `holdingMode`
- **File/symbol:** `storage.ts#holdFlowers:1348-1390`; consumer `crop-quality.ts:1259-1264`.
- **Why:** MI-05 is only half-resolved: Night re-derives holding mode from cooler condition because no field is written.
- **Exact fix:** persist `holdingMode` on `storageQuality` and prefer it in `advanceFlowerQuality`.
- **Positive regression:** readout reports the mode actually used.
- **Negative regression:** a failed cooler still forces no-cooler decay.

## MI-05 (Low, source-verified) — No flower NAV line for margin comparison
- **File/symbol:** `src/farmbench/engine/state/nav.ts#detailedNavSync` → `scoring.ts#computeDetailedNav`.
- **Why:** without a flowers slice, the low-input and high-input strategies cannot be compared from NAV.
- **Exact fix:** add a flower slice keyed off `isFlowerLot`.
- **Positive regression:** held bunch lots appear once in the flowers slice.
- **Negative regression:** grain lots do not.

## MI-06 (Low, source-verified) — Cut labour fallback charges cash
- **File/symbol:** `src/farmbench/engine/crop-completion.ts:1605-1626`.
- **Why:** when no worker/PPE/shift capacity exists, a synthetic labor/cash line is posted instead of surfacing the shortfall.
- **Exact fix:** queue or reject with an enabling tool.
- **Positive regression:** no worker → queued, no charge.
- **Negative regression:** employed worker → exactly one labour line.

---

## Confirmed resolved (not re-reported as open)
- **MI-04 (labour ledger):** per-cut labour posts via `postFlowerCutLabour` (`labor.ts:233`).
- **MI-06 (cull outlet):** `flower_cull` accepts cull bunches (`markets.json:117-132`).
- **AUD-03 (standing):** `buyer-standing.ts#buyerStandingBlock`.
- **HI-04 (transplants):** `TRANSPLANT_CROPS` carries both flower ids (`transplants.ts:51-60`).
- **AUD-02:** flower heat rule and branch now exist (`timing-curves.ts:682-695`, `crop-zones.ts:1507-1509`).
