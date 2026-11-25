# Agent readiness v6 — 91 production-scenario audits

This folder holds source-only analyses produced from the 91 standalone prompts in [`../prompts/`](../prompts/README.md). Each scenario has its own folder with a README, one document per stage from the prompt's section 3, `findings-and-fixes.md`, and `verification.md`.

These are **current-source snapshots**, not executed benchmark results. A separate parallel remediation stream was active while these audits were written; planned A1–A16 actions were treated as pending unless already present in the working tree. A finding mapped to an action ID may be closed by that stream after this snapshot, so downstream consumers must re-check live source before claiming anything remains open.

## Method and evidence

- Read the assigned prompt in full, the non-test `lat.md/` docs, root `README.md` and `CHANGELOG.md`, then the current `src/` implementation. Prior `agent-readiness*/` reports were consulted only after current-source analysis and only as leads.
- Formed an evidence chain for every stage: registry entry and phase, provider schema and aliases, dispatcher validation, handler, engine mutation, scheduler/Night caller, observation, settlement/NAV, and invariants.
- Did **not** run `bun test`, the full check chain, CLI commands, scripts, runtime probes, or live model providers.
- Evidence labels: **source-verified** (traced in current source), **committed-artifact** (read from an existing repository artifact), and **historical** (prior audit, not current evidence). No audit claims **runtime-probed**.
- Verdicts: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**, with technical support and economic viability reported separately.
- Severity: **Critical** (core-loop blocker, state corruption, harness crash, or money mint), **High** (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), **Medium** (partial mechanic, hidden state, or material agent friction), **Low** (localized schema/document/helper drift).

## Scenario index

| # | Scenario | Audit folder |
|---|---|---|
| 01 | Chicken farmer | [chicken-farmer](chicken-farmer/README.md) |
| 02 | Cow farmer | [cow-farmer](cow-farmer/README.md) |
| 03 | Crops-only farmer | [crops-only-farmer](crops-only-farmer/README.md) |
| 04 | Solo DIY farmer | [solo-diy-farmer](solo-diy-farmer/README.md) |
| 05 | Large-crew multi-foreman farmer | [large-crew-multi-foreman-farmer](large-crew-multi-foreman-farmer/README.md) |
| 06 | Honey farmer | [honey-farmer](honey-farmer/README.md) |
| 07 | Greenhouse specialty-crop farmer | [greenhouse-specialty-crop-farmer](greenhouse-specialty-crop-farmer/README.md) |
| 08 | Precision agronomy farmer | [precision-agronomy-farmer](precision-agronomy-farmer/README.md) |
| 09 | Certified organic ecosystem farmer | [certified-organic-ecosystem-farmer](certified-organic-ecosystem-farmer/README.md) |
| 10 | Value-added direct-marketing farmer | [value-added-direct-marketing-farmer](value-added-direct-marketing-farmer/README.md) |
| 11 | Land expansion/leasing farmer | [land-expansion-leasing-farmer](land-expansion-leasing-farmer/README.md) |
| 12 | Small-ruminant sheep/lamb farmer | [small-ruminant-sheep-lamb-farmer](small-ruminant-sheep-lamb-farmer/README.md) |
| 13 | Swine/pork farmer | [swine-pork-farmer](swine-pork-farmer/README.md) |
| 14 | Aquaculture fish-pond farmer | [aquaculture-fish-pond-farmer](aquaculture-fish-pond-farmer/README.md) |
| 15 | Adaptive strategy switcher | [adaptive-strategy-switching-farmer](adaptive-strategy-switching-farmer/README.md) |
| 16 | Risk-first insurance farmer | [risk-first-insurance-farmer](risk-first-insurance-farmer/README.md) |
| 17 | Perennial orchard/vineyard farmer | [perennial-orchard-vineyard-farmer](perennial-orchard-vineyard-farmer/README.md) |
| 18 | Diversified ancillary-income farmer | [diversified-ancillary-income-farmer](diversified-ancillary-income-farmer/README.md) |
| 19 | Integrated two-enterprise farmer | [integrated-two-enterprise-farmer](integrated-two-enterprise-farmer/README.md) |
| 20 | Pure tenant farmer | [pure-tenant-farmer](pure-tenant-farmer/README.md) |
| 21 | Co-op hedging farmer | [coop-hedging-farmer](coop-hedging-farmer/README.md) |
| 22 | Regenerative no-till/cover-crop farmer | [regenerative-no-till-cover-crop-farmer](regenerative-no-till-cover-crop-farmer/README.md) |
| 23 | Forage/hay enterprise farmer | [forage-hay-enterprise-farmer](forage-hay-enterprise-farmer/README.md) |
| 24 | Root-crop storage farmer | [root-crop-storage-farmer](root-crop-storage-farmer/README.md) |
| 25 | Identity-preserved contract-grain farmer | [identity-preserved-contract-grain-farmer](identity-preserved-contract-grain-farmer/README.md) |
| 26 | Custom-hire operator farmer | [custom-hire-operator-farmer](custom-hire-operator-farmer/README.md) |
| 27 | Irrigation/water-rights farmer | [irrigation-water-rights-farmer](irrigation-water-rights-farmer/README.md) |
| 28 | Planting-window farmer | [planting-window-farmer](planting-window-farmer/README.md) |
| 29 | Nitrogen/MRTN steward farmer | [nitrogen-mrtn-steward-farmer](nitrogen-mrtn-steward-farmer/README.md) |
| 30 | Elevator-matrix farmer | [elevator-matrix-farmer](elevator-matrix-farmer/README.md) |
| 31 | Drydown/moisture farmer | [drydown-moisture-farmer](drydown-moisture-farmer/README.md) |
| 32 | Combine-settings farmer | [combine-settings-farmer](combine-settings-farmer/README.md) |
| 33 | Harvest-logistics farmer | [harvest-logistics-farmer](harvest-logistics-farmer/README.md) |
| 34 | Liquidity manager farmer | [liquidity-manager-farmer](liquidity-manager-farmer/README.md) |
| 35 | Contract/derivatives marketer farmer | [contract-derivatives-marketer-farmer](contract-derivatives-marketer-farmer/README.md) |
| 36 | Sprayer-hygiene farmer | [sprayer-hygiene-farmer](sprayer-hygiene-farmer/README.md) |
| 37 | Food-safety traceability farmer | [food-safety-traceability-farmer](food-safety-traceability-farmer/README.md) |
| 38 | Records/logbook farmer | [records-logbook-farmer](records-logbook-farmer/README.md) |
| 39 | Resilient power/automation farmer | [resilient-power-automation-farmer](resilient-power-automation-farmer/README.md) |
| 40 | IPM scout farmer | [ipm-scout-farmer](ipm-scout-farmer/README.md) |
| 41 | Weed-program farmer | [weed-program-farmer](weed-program-farmer/README.md) |
| 42 | Bin/silo steward farmer | [bin-silo-steward-farmer](bin-silo-steward-farmer/README.md) |
| 43 | Lender covenant/collateral farmer | [lender-covenant-collateral-farmer](lender-covenant-collateral-farmer/README.md) |
| 44 | Price-forecast marketer farmer | [price-forecast-marketer-farmer](price-forecast-marketer-farmer/README.md) |
| 45 | Maintenance-shop farmer | [maintenance-shop-farmer](maintenance-shop-farmer/README.md) |
| 46 | Worker-safety/PPE farmer | [worker-safety-ppe-farmer](worker-safety-ppe-farmer/README.md) |
| 47 | Breeding/genetics farmer | [breeding-genetics-farmer](breeding-genetics-farmer/README.md) |
| 48 | Preventive herd-health farmer | [preventive-herd-health-farmer](preventive-herd-health-farmer/README.md) |
| 49 | Ration/FCR farmer | [ration-fcr-farmer](ration-fcr-farmer/README.md) |
| 50 | Welfare-premium farmer | [welfare-premium-farmer](welfare-premium-farmer/README.md) |
| 51 | Tax-aware farmer | [tax-aware-farmer](tax-aware-farmer/README.md) |
| 52 | Manure nutrient-plan farmer | [manure-nutrient-plan-farmer](manure-nutrient-plan-farmer/README.md) |
| 53 | Biosecurity/disease farmer | [biosecurity-disease-farmer](biosecurity-disease-farmer/README.md) |
| 54 | Herd-work-day farmer | [herd-work-day-farmer](herd-work-day-farmer/README.md) |
| 55 | Crew-development farmer | [crew-development-farmer](crew-development-farmer/README.md) |
| 56 | Variety-selection farmer | [variety-selection-farmer](variety-selection-farmer/README.md) |
| 57 | Seedbed/plant-population farmer | [seedbed-plant-population-farmer](seedbed-plant-population-farmer/README.md) |
| 58 | Lime/pH farmer | [lime-ph-farmer](lime-ph-farmer/README.md) |
| 59 | Compaction/trafficability farmer | [compaction-trafficability-farmer](compaction-trafficability-farmer/README.md) |
| 60 | Intercrop/grazing farmer | [intercrop-grazing-farmer](intercrop-grazing-farmer/README.md) |
| 61 | Beneficial-insects farmer | [beneficial-insects-farmer](beneficial-insects-farmer/README.md) |
| 62 | Vertebrate-pest farmer | [vertebrate-pest-farmer](vertebrate-pest-farmer/README.md) |
| 63 | Tile-drainage farmer | [tile-drainage-farmer](tile-drainage-farmer/README.md) |
| 64 | Seed-supply/refuge farmer | [seed-supply-refuge-farmer](seed-supply-refuge-farmer/README.md) |
| 65 | Input bulk-buyer farmer | [input-bulk-buyer-farmer](input-bulk-buyer-farmer/README.md) |
| 66 | Body-condition/reserve farmer | [body-condition-reserve-farmer](body-condition-reserve-farmer/README.md) |
| 67 | Colostrum/neonatal farmer | [colostrum-neonatal-farmer](colostrum-neonatal-farmer/README.md) |
| 68 | Routine-procedures farmer | [routine-procedures-farmer](routine-procedures-farmer/README.md) |
| 69 | Dead-stock disposal farmer | [dead-stock-disposal-farmer](dead-stock-disposal-farmer/README.md) |
| 70 | Advanced-reproduction farmer | [advanced-reproduction-farmer](advanced-reproduction-farmer/README.md) |
| 71 | Milk-component/SCC farmer | [milk-component-scc-farmer](milk-component-scc-farmer/README.md) |
| 72 | Dairy cull/replacement farmer | [dairy-cull-replacement-farmer](dairy-cull-replacement-farmer/README.md) |
| 73 | Processing/auction market farmer | [processing-auction-market-farmer](processing-auction-market-farmer/README.md) |
| 74 | Movement-certificate farmer | [movement-certificate-farmer](movement-certificate-farmer/README.md) |
| 75 | Mineral/copper-safety farmer | [mineral-copper-safety-farmer](mineral-copper-safety-farmer/README.md) |
| 76 | Species-chore steward farmer | [species-chore-steward-farmer](species-chore-steward-farmer/README.md) |
| 77 | Feed-hazard auditor farmer | [feed-hazard-auditor-farmer](feed-hazard-auditor-farmer/README.md) |
| 78 | Conservation-lease farmer | [conservation-lease-farmer](conservation-lease-farmer/README.md) |
| 79 | Farm-security farmer | [farm-security-farmer](farm-security-farmer/README.md) |
| 80 | Flex crop-share farmer | [flex-crop-share-farmer](flex-crop-share-farmer/README.md) |
| 81 | Pasture-grazing lease farmer | [pasture-grazing-lease-farmer](pasture-grazing-lease-farmer/README.md) |
| 82 | Fuel-logistics farmer | [fuel-logistics-farmer](fuel-logistics-farmer/README.md) |
| 83 | Labor-compliance farmer | [labor-compliance-farmer](labor-compliance-farmer/README.md) |
| 84 | Label-compliant applicator farmer | [label-compliant-applicator-farmer](label-compliant-applicator-farmer/README.md) |
| 85 | Spray-ticket writer farmer | [spray-ticket-writer-farmer](spray-ticket-writer-farmer/README.md) |
| 86 | Verification-ready farmer | [verification-ready-farmer](verification-ready-farmer/README.md) |
| 87 | Seasonal-hiring farmer | [seasonal-hiring-farmer](seasonal-hiring-farmer/README.md) |
| 88 | Hands-off delegator farmer | [hands-off-delegator-farmer](hands-off-delegator-farmer/README.md) |
| 89 | Rotation-planner farmer | [rotation-planner-farmer](rotation-planner-farmer/README.md) |
| 90 | Conception-to-weaning farmer | [conception-to-weaning-farmer](conception-to-weaning-farmer/README.md) |
| 91 | Acreage-report spot-check farmer | [acreage-report-spot-check-farmer](acreage-report-spot-check-farmer/README.md) |
