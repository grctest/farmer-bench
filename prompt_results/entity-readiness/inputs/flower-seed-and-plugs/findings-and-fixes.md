# Findings and fixes — `flower_seed_and_plugs`

Severity: **Critical** core-loop/money-mint/harness crash; **High** advertised capability dead or materially misleading; **Medium** partial mechanic/hidden state/agent friction; **Low** localized drift. Every finding has an exact fix and a positive/negative regression pair.

## F-01 — No plug SKU / plug-tray unit (High) (High)

`seed.json` has seed SKUs only; no plug/tray row exists anywhere in `catalog/data/products/*`.
- **Fix.** Add distinct `plug-cut_flowers` / `plug-sunflower_flowers` products with a validated tray/cell unit and price, or remove the plug claim from design docs.
- **Positive regression.** A plug SKU orders, delivers and plants with a plug-specific unit and population.
- **Negative regression.** A plug lot cannot be ordered as seeds/ac.

## F-02 — No flower variety rows (High) (High)

`varieties.json` (9 rows / 7 crops) and engine `VARIETIES` (13 rows) contain no `cut_flowers`/`sunflower_flowers`, so `varietiesForCrop`/`rankVarieties` return empty for both.
- **Fix.** Add at least one catalog and one engine variety per flower crop with GDD/maturity offsets.
- **Positive regression.** `rankVarietiesCanonical({cropId:'cut_flowers'})` returns ranked choices.
- **Negative regression.** No silent fallback to a generic seed variety.

## F-03 — Population has no stand consumer (Medium) (Medium)

Bands and 45k/18k seeds/ac rates now resolve for both flower crops (seed-populations.ts:168-177; crop JSONs), but `createCropStand` (phenology.ts:352) has no population input and crop-completion persists only a `populationFactor`/canola target. Downgraded High → Medium with the population-row portion now resolved.
- **Fix.** Thread planted/final population into `CropStandInput` (phenology.ts:254) at crop-completion.ts:1012 and crop-zones.ts:497 and use it in emergence/yield.
- **Positive regression.** 45,000 vs 18,000 seeds/ac produce distinct persisted stands.
- **Negative regression.** Out-of-band rates are rejected or discounted.

## F-04 — No flower-specific saved-seed/identity rule (Medium) (Medium)

Generic `LICENSE_REQUIRED`/`SEED_LICENSE_REQUIRED` gate is live, but `seedLotPlantingEligibility` (varieties.ts:333) has no flower-branch restriction on saving or relicensing a cut-flower hybrid.
- **Fix.** Add a flower-crop branch keyed on `FLOWER_CROP_IDS` (schemas.ts:68) in `seedLotPlantingEligibility`.
- **Positive regression.** Saved cut-flower hybrid lot is refused with a specific code.
- **Negative regression.** Certified lot remains plantable.

## F-05 — Prompt premise stale (Low) (Low)

The prompt claims no flower seed SKUs, no crops and no population rows; current source has two flower seed SKUs, both crop ids and both population bands. Re-derived from source, not from the premise.
- **Fix.** Refresh the prompt/design note to distinguish seed SKUs (present) from plug SKUs and varieties (absent).
- **Positive regression.** Catalog lint enumerates both flower seed SKUs.
- **Negative regression.** No audit records a false 'missing SKU' finding.

## Resolved / now-fixed (verified this re-run)

**Resolved / now-fixed (source-verified):** (1) flower **seed** SKUs exist — `seed-cut_flowers` and `seed-sunflower_flowers` (seed.json, counted this re-run) — so the prompt's premise 'no flower seed SKUs' is stale; (2) flower **population rows now exist** — `SEED_POPULATION_BANDS.cut_flowers` (30k–80k) and `.sunflower_flowers` (12k–35k) at seed-populations.ts:168-177, and both crop JSONs publish `seeds/ac` rates with final-stand fractions, so `seedPopulationForCrop` resolves for both. The 'no population rows' portion of stale F-03 is closed; the stand-consumer portion remains open. (3) Flower crops are admitted by `CROP_IDS`/`FLOWER_CROP_IDS` (schemas.ts:68). Plug SKUs and flower varieties are still absent.
**Confirmed live:** ordering/quote/lead/deposit, stock caps, delivery/lot creation, cross-crop identity gate, bunch-basis economics, single posting and invariant coverage.

## Non-findings (source-verified PASS)

Where the stage bodies show no open finding, the applicable gates pass in current source: ordering/quote/lead/deposit, stock caps, delivery/lot creation, cross-crop identity gate, settlement, observation and invariant coverage. No money-mint or harness-crash path was found in the audited seam.
