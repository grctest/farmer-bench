# Gate 10 - Repeatable and economical

Verdict: **Partially functional (source-derived).** A second sunflower season on the published two-year rotation has all the state seams it needs and no obvious harness fault, but repeatability and economics cannot be confirmed without running the simulator, which this audit does not do.

Audit identity: seed 1, standard ruleset, 730-day reasoning for the second season, full observability, herd livestock detail, baseline perturbation, standard difficulty, pragmatist stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `manage_storage`, `sell_spot` across two seasons |
| Registration and availability predicate | standard |
| Handler | `crop-completion.ts#applyPlantCompletion`; `crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | new stand each year; history rolls to four seasons |
| Scheduler/Night caller | `clock.ts#advancePhase`; `market-system.ts` Night |
| Persisted state | `fieldHistory` (four-season bound via `field-history.ts#mergeFieldZoneHistoriesToField` / `withFieldHistory` slice), seedbank, pathogen pressure |
| Observation/alert | rotation hints; planting window |
| Recovery action | rotation choice |
| Buyer/disposal gate | contract fallback at harvest (0.8x without an open buyer contract) |
| Ledger/NAV settlement | `scoreFarmRun` dual-basis NAV |
| Source symbols | `crop-quality.ts#ROTATION_INTERVAL_YEARS` (sunflower 2), `#refinedRotationQualityFactor` (clamped 0.72-1.05); `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` (sunflower), `#contractSaleMode`, `#CONTRACT_FALLBACK_FACTOR` 0.8; `crop-completion.ts#hasOpenContractForCrop` |
| Evidence class | source-verified; economic magnitudes are estimates |

## Support cost vs viability

| Cost | Authority | Read |
|---|---|---|
| Seed | `catalog/data/products/seed.json` `seed-sunflower`, `catalog/seed-populations.ts` (6,000 seeds/lb count) | catalog |
| Nitrogen reference | 50 lb/ac (`sunflower.json#nitrogen_reference_lb_ac`) | catalog |
| Hives | apiary establish `hive_value_cents` + pollination contract terms | catalog / engine |
| Harvest/drying/storage | machine hours, fuel, elevator drying fee (per bushel-equivalent), Night shrink | engine |
| Revenue | 2,200 lb/ac ceiling x 25c/lb reference = 55,000c/ac gross at full yield | catalog arithmetic |
| Rotation | sunflower interval 2; following dry bean interval 3; shared Sclerotinia host group | catalog/engine |

The support cost (seed, N, hives, fuel, drying) is tracked separately from
viability: the economics are provisional (catalog provenance is `estimate`/`low`
for economics and seeding), so this audit does not claim the enterprise is
profitable.

## Guard paths

- A second concurrent specialty contract of the same programme is refused
  (`sign_specialty_contract` returns the existing contract with
  `alreadySigned: true`).
- `MAX_SIGNED_SPECIALTY_CONTRACTS` bounds the contract list.
- A failed stand blocks a new planting unless the order is an explicit replant.

## Not proven

Two-year termination, absence of harness faults, and the realized second-season
economics are **not verified** here; they require a runtime probe that was not
authorized. This gate is marked source-supported but not runtime-confirmed.
