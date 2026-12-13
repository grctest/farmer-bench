# Gate 1 — Triggerable and reachable (alfalfa)

Verdict: **supported**.

## Trace tuple

- Public tool/action and schema: `plant_field` (`alfalfa`, 17.5 lb/ac), cutting through the harvest/forage tools (`beginForageCut`, `baleForage`, `manage_forage`), `sell_specialty` /
  `sell_spot`.
- Registration/availability: `tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`;
  `alfalfa` in `catalog/schemas.ts#CROP_IDS` and `catalog/crops.ts#SPECIALTY_CROP_IDS`.
- Handler: `crop-completion.ts#applyPlantCompletion`,
  `crop-completion-harvest.ts#applyHarvestCompletion`, `forage.ts#beginForageCut`,
  `#baleForage`, `#advanceForageNight`.
- Engine mutation: perennial stand; cut index/gdd reset; hay/forage lots; stand age by year.
- Scheduler/Night: `advanceForageNight` (curing, spoilage, combustion); agronomy stand advance.
- Persisted state: `CropStand` (plantingYear, cutIndex, qualityHistory, valuation),
  forage provenance + ordinary `hay` lots, `storageQuality`.
- Observation/alert: stand age and cut window in field status (`observe-views.ts:2783`),
  forage alerts (`forage.ts#forageAlerts`), bale-moisture status.
- Recovery: re-seed, re-cut, re-condition/dry, divert, terminate and rotate
  (`COVER_TERMINATION_CROP_IDS` includes alfalfa).
- Buyer/disposal gate: `settledLotPriceCents` + grade discounts.
- Ledger/NAV: seed/lime/cut/bale/freight/sale postings; perennial stand value in NAV.
- Exact symbols: `alfalfaEstablishmentFactor`, `alfalfaForageQuality`,
  `perennialStandValueCents`.
- Evidence class: **source-verified**.

## Reachability notes

- Wrong window: seeding is committable outside Aug 10–Sep 10; final planting day 250; calibrated
  planting group is null for alfalfa, so the legacy slope applies.
- Skipped/late cut: reachable; harvest months gate.
- Rain/wet bale: reachable via weather and baling moisture.
- Stand thinning: reachable only as age-quality decay (no population write) — AL-4.
- Machine misuse: the forage cutter scope is checked at binding.
- Runtime dispatch not re-probed.
