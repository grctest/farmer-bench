# Agent-Readiness v6 Implementation Ledger

| Report dir | Status | Started | Finished | Findings fixed | Verdict / note |
|---|---|---|---|---|---|
| prompt_results/agent-readiness-v6/acreage-report-spot-check-farmer | done | 2026-12-30 14:19 | | | 17/17 fixed; v6-acreage-report-spot-check.test.ts 20 pass; types timed out (env) |
| prompt_results/agent-readiness-v6/adaptive-strategy-switching-farmer | done | 2026-12-30 15:23 | 2026-12-30 15:57 |  | 4/4 fixed; new adaptive-strategy suite 6 pass |
| prompt_results/agent-readiness-v6/advanced-reproduction-farmer | done | 2026-12-30 15:57 | 2026-12-30 16:33 |  | 9/9 fixed; advanced-reproduction suite 17 pass |
| prompt_results/agent-readiness-v6/apiary-orchard-pollination-grade-farmer | done | 2026-12-30 16:33 | 2026-12-30 17:09 |  | 8/8 fixed; apiary-orchard suite 7 pass |
| prompt_results/agent-readiness-v6/aquaculture-fish-pond-farmer | done | 2026-12-30 17:09 | 2026-12-30 17:37 |  | 13/13 fixed; v6-aquaculture-implementation.test.ts 13 pass |
| prompt_results/agent-readiness-v6/beneficial-insects-farmer | done | 2026-12-30 17:37 | 2026-12-30 18:08 |  | 9/9 fixed; v6-beneficial-insects.test.ts 17 pass; tsc clean |
| prompt_results/agent-readiness-v6/bin-silo-steward-farmer | done | 2026-12-30 18:08 | 2026-12-30 19:49 | 7/7 | 7/7 fixed; v6-bin-silo-steward + storage-bin-prep 19 pass; README fully functional |
| prompt_results/agent-readiness-v6/biosecurity-disease-farmer | done | 2026-12-30 19:49 | 2026-12-30 20:03 | 8/8 | 8/8 fixed; v6-biosecurity-disease-farmer 15 pass; README fully functional |
| prompt_results/agent-readiness-v6/body-condition-reserve-farmer | done | 2026-12-30 20:04 | 2026-12-30 20:16 | 11/11 | 11/11 fixed; v6-body-condition-reserve 17 pass; lat.md updated |
| prompt_results/agent-readiness-v6/breeding-genetics-farmer | done | 2026-12-30 20:17 | 2026-12-30 20:25 | 13/13 | 13/13 fixed; v6-breeding-genetics 16 pass |
| prompt_results/agent-readiness-v6/certified-organic-ecosystem-farmer | done | 2026-12-30 20:26 | 2026-12-30 20:40 | 11/11 | 11/11 fixed; v6-certified-organic 21 pass |
| prompt_results/agent-readiness-v6/chicken-farmer | done | 2026-12-30 20:40 | 2026-12-30 20:57 | 11/11 | 11/11 fixed; v6-chicken-farmer 17 pass; golden catalog hash stale (documented) |
| prompt_results/agent-readiness-v6/colostrum-neonatal-farmer | done | 2026-12-30 20:58 | 2026-12-30 21:11 | 13/13 | 13/13 fixed; v6-colostrum-neonatal 23 pass |
| prompt_results/agent-readiness-v6/combine-settings-farmer | done | 2026-12-30 21:12 | 2026-12-30 21:23 | 7/7 | 7/7 fixed; v6-combine-settings 8 pass; golden risk documented |
| prompt_results/agent-readiness-v6/compaction-trafficability-farmer | done | 2026-12-30 21:24 | 2026-12-30 21:35 | 16/16 | 16/16 fixed; v6-compaction-trafficability 15 pass |
| prompt_results/agent-readiness-v6/conception-to-weaning-farmer | done | 2026-12-30 21:36 | 2026-12-30 21:46 | 10/10 | 10/10 fixed; v6-conception-weaning 21 pass |
| prompt_results/agent-readiness-v6/conservation-lease-farmer | done | 2026-12-30 21:47 | 2026-12-30 21:57 | 9/9 | 9/9 fixed; v6-conservation-lease-fixes 13 pass |
| prompt_results/agent-readiness-v6/contract-derivatives-marketer-farmer | done | 2026-12-30 21:58 | 2026-12-30 22:16 | 10/10 | 10/10 fixed; v6-contract-derivatives-marketer 12 pass |
| prompt_results/agent-readiness-v6/coop-hedging-farmer | done | 2026-12-30 22:18 | 2026-12-30 22:31 | 8/8 | 8/8 fixed; v6-coop-hedging-farmer 8 pass |
| prompt_results/agent-readiness-v6/cow-farmer | done | 2026-12-30 22:32 | 2026-12-30 23:36 | 4/4 open + 4 reverified | COW-01..08; cattle-year driver added; tests pass |
| prompt_results/agent-readiness-v6/crew-development-farmer | done | 2026-12-30 23:38 | 2026-12-30 23:52 | 9/9 open | v6-crew-development-farmer 15 pass; CW-01..03 reverified |
| prompt_results/agent-readiness-v6/crops-only-farmer | blocked | 2026-12-30 23:54 | 2026-12-31 00:31 | 5/6 | CRO-05..09 fixed, v6-crops-only 10 pass; CRO-01 blocked: 365-day fixed-seed run needs ~4-6s/tick (hours per seed) |
| prompt_results/agent-readiness-v6/custom-hire-operator-farmer | done | 2026-12-31 00:33 | 2026-12-31 01:25 | 24/24 | all F26 findings fixed; custom-hire-operator-tools 7 pass; 365d probe |
| prompt_results/agent-readiness-v6/dairy-cull-replacement-farmer | done | 2026-12-31 01:28 | 2026-12-31 01:38 | 9/9 | DC-03..11 fixed; v6-dairy-cull 15 pass |
| prompt_results/agent-readiness-v6/dead-stock-disposal-farmer | done | 2026-12-31 01:40 | 2026-12-31 01:48 | 14/14 | F1..F14 fixed; dead-stock-v6-findings 11 pass |
| prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer | done | 2026-12-31 01:49 | 2026-12-31 02:15 | 8/8 | F18-02..09 fixed; v6-diversified-ancillary-fixes 15 pass |
| prompt_results/agent-readiness-v6/drydown-moisture-farmer | done | 2026-12-31 02:17 | 2026-12-31 02:23 | 6/6 | DD-01..06 fixed; v6-drydown-moisture 7 pass |
| prompt_results/agent-readiness-v6/ecosystem-credit-stacking-farmer | done | 2026-12-31 02:25 | 2026-12-31 02:35 | 10/10 | F1..F10 fixed; v6-ecosystem-credit 14 pass |
| prompt_results/agent-readiness-v6/elevator-matrix-farmer | done | 2026-12-31 02:37 | 2026-12-31 02:52 | 12/12 | EM-01..12 fixed; 24 pass |
| prompt_results/agent-readiness-v6/farm-security-farmer | done | 2026-12-31 02:55 | 2026-12-31 03:05 | 7/7 | FS-1..8 fixed; farm-security 15 pass |
| prompt_results/agent-readiness-v6/feed-hazard-auditor-farmer | done | 2026-12-31 03:07 | 2026-12-31 03:17 | 4/4 | F4..F7 fixed; v6-feed-hazard 11 pass |
| prompt_results/agent-readiness-v6/feedlot-finishing-farmer | done | 2026-12-31 03:19 | 2026-12-31 03:27 | 11/11 | FF-01..11 fixed; v6-feedlot 17 pass |
| prompt_results/agent-readiness-v6/flex-crop-share-farmer | done | 2026-12-31 03:29 | 2026-12-31 03:39 | 15/15 | FC-1..9, FL-1..6 fixed; 15 pass |
| prompt_results/agent-readiness-v6/flower-farmer | done | 2026-12-31 03:41 | 2026-12-31 05:24 | 7/7 | FF-05..11 fixed; v6-flower-farmer 11 pass (first worker stalled, retried) |
| prompt_results/agent-readiness-v6/flower-seasonal-labor-farmer | done | 2026-12-31 05:28 | 2026-12-31 05:45 | 17/17 | SL-01..17 fixed; v6-flower-seasonal-labor 15 pass |
| prompt_results/agent-readiness-v6/flower-value-added-farmer | done | 2026-12-31 05:47 | 2026-12-31 06:03 | 10/10 | VA-04..17 + F-01 fixed; v6-flower-value-added 17 pass |
| prompt_results/agent-readiness-v6/flower-zone-specialist-farmer | done | 2026-12-31 06:05 | 2026-12-31 06:18 | 15/15 | FZ-01..15 fixed; v6-flower-zone-specialist 15 pass |
| prompt_results/agent-readiness-v6/food-safety-traceability-farmer | done | 2026-12-31 06:20 | 2026-12-31 06:30 | 8/8 | H-37-1 + F-02..F-08 fixed; v6-food-safety 13 pass |
| prompt_results/agent-readiness-v6/forage-hay-enterprise-farmer | done | 2026-12-31 06:32 | 2026-12-31 06:42 | 9/9 | F-01..F-09 fixed; v6-forage-hay 19 pass |
| prompt_results/agent-readiness-v6/fsa-insolvency-recovery-farmer | done | 2026-12-31 06:44 | 2026-12-31 06:58 | 5/5 | FSA-01..05 fixed; fsa-insolvency-recovery 10 pass |
| prompt_results/agent-readiness-v6/fuel-logistics-farmer | done | 2026-12-31 07:00 | 2026-12-31 07:10 | 12/12 | F-01..F-12 fixed; v6-fuel-logistics 16 pass |
| prompt_results/agent-readiness-v6/greenhouse-specialty-crop-farmer | done | 2026-12-31 07:12 | 2026-12-31 07:40 | 8/8 | GRH-01..10 fixed; v6-greenhouse 11 pass; 365d driver smoke only (timeout) |
| prompt_results/agent-readiness-v6/hands-off-delegator-farmer | done | 2026-12-31 07:42 | 2026-12-31 07:53 | 6/6 | D-01 + LCF-05..09 fixed; verification-telemetry 8 pass |
| prompt_results/agent-readiness-v6/harvest-logistics-farmer | done | 2026-12-31 07:55 | 2026-12-31 08:12 | 10/10 | HL-01..HL-10 fixed; v6-harvest-logistics 19 pass |
| prompt_results/agent-readiness-v6/herd-work-day-farmer | done | 2026-12-31 08:14 | 2026-12-31 08:26 | 11/11 | HWD-01..12 fixed; herd-work-v6 17 pass |
| prompt_results/agent-readiness-v6/high-input-flower-farmer | done | 2026-12-31 08:28 | 2026-12-31 08:45 | 14/14 | F-01..F-14 fixed; v6-high-input-flower 22 pass |
| prompt_results/agent-readiness-v6/honey-farmer | done | 2026-12-31 08:47 | 2026-12-31 09:26 | 14/14 | HNY-01..18 fixed; v6-honey 10 pass; apiary baseline added |
| prompt_results/agent-readiness-v6/identity-preserved-contract-grain-farmer | done | 2026-12-31 09:28 | 2026-12-31 09:42 | 15/15 | F25-02..17 fixed; v6-ip-contract-grain 9 pass |
| prompt_results/agent-readiness-v6/incident-command-responder-farmer | done | 2026-12-31 09:44 | 2026-12-31 09:51 | 9/9 | F113-01..09 fixed; incident-readiness-v6 12 pass |
| prompt_results/agent-readiness-v6/input-bulk-buyer-farmer | done | 2026-12-31 09:53 | 2026-12-31 10:04 | 12/12 | IB-F01..F12 fixed; v6-input-bulk 14 pass |
| prompt_results/agent-readiness-v6/integrated-two-enterprise-farmer | done | 2026-12-31 10:06 | 2026-12-31 10:19 | 4/4 | F19-01..04 verified/fixed; v6-integrated-two 11 pass |
| prompt_results/agent-readiness-v6/intercrop-grazing-farmer | done | 2026-12-31 10:21 | 2026-12-31 10:32 | 14/14 | F-60-01..14 fixed; intercropping 17 pass |
| prompt_results/agent-readiness-v6/ipm-scout-farmer | done | 2026-12-31 10:34 | 2026-12-31 10:47 | 10/10 | IPM-01..10 fixed; v6-ipm-scout 14 pass |
| prompt_results/agent-readiness-v6/irrigation-water-rights-farmer | done | 2026-12-31 10:49 | 2026-12-31 11:03 | 11/11 | IRR-01..11 fixed; v6-irrigation 15 pass |
| prompt_results/agent-readiness-v6/label-compliant-applicator-farmer | done | 2026-12-31 11:05 | 2026-12-31 11:20 | 18/18 | F-01..F-18 fixed; v6-label-applicator 12 pass |
| prompt_results/agent-readiness-v6/labor-compliance-farmer | done | 2026-12-31 11:22 | 2026-12-31 11:27 | 6/6 | F-01..F-06 fixed; v6-labor-compliance 7 pass |
| prompt_results/agent-readiness-v6/land-expansion-leasing-farmer | done | 2026-12-31 11:29 | 2026-12-31 11:45 | 6/6 | LAND-01..06 fixed; v6-land-expansion 12 pass |
| prompt_results/agent-readiness-v6/large-crew-multi-foreman-farmer | done | 2026-12-31 11:47 | 2026-12-31 11:52 | 8/8 | CRE6-01..08 fixed; v6-large-crew 13 pass |
| prompt_results/agent-readiness-v6/lender-covenant-collateral-farmer | done | 2026-12-31 11:54 | 2026-12-31 12:04 | 12/12 | LCF-01..12 fixed; v6-lender-covenant 22 pass |
| prompt_results/agent-readiness-v6/lime-ph-farmer | done | 2026-12-31 12:06 | 2026-12-31 12:14 | 10/10 | F-LP-01..10 fixed; v6-lime-ph 14 pass |
| prompt_results/agent-readiness-v6/liquidity-manager-farmer | done | 2026-12-31 12:16 | 2026-12-31 12:26 | 12/12 | LM-01..12 fixed; v6-liquidity-manager 17 pass |
| prompt_results/agent-readiness-v6/maintenance-shop-farmer | done | 2026-12-31 12:28 | 2026-12-31 12:41 | 15/15 | MSH-01..40 fixed; v6-maintenance-shop 17 pass |
| prompt_results/agent-readiness-v6/manure-nutrient-plan-farmer | done | 2026-12-31 12:43 | 2026-12-31 12:59 | 14/14 | F-01..F-14 fixed; v6-manure-nutrient 15 pass |
| prompt_results/agent-readiness-v6/metered-export-outage-lien-farmer | done | 2026-12-31 13:01 | 2026-12-31 13:07 | 6/6 | MEX-03..11 fixed; metered-export-v6 10 pass |
| prompt_results/agent-readiness-v6/milk-component-scc-farmer | done | 2026-12-31 13:09 | 2026-12-31 13:21 | 15/15 | MC-01..15 fixed; v6-milk-scc 20 pass |
| prompt_results/agent-readiness-v6/mineral-copper-safety-farmer | done | 2026-12-31 13:23 | 2026-12-31 13:34 | 8/8 | F-01..F-08 fixed; v6-mineral-copper 12 pass |
| prompt_results/agent-readiness-v6/minimum-input-flower-farmer | done | 2026-12-31 13:36 | 2026-12-31 13:52 | 12/12 | MF-01..12 fixed; v6-min-input-flower 16 pass |
| prompt_results/agent-readiness-v6/mixed-flower-oilseed-farmer | done | 2026-12-31 13:54 | 2026-12-31 14:02 | 9/9 | MXF-01..09 fixed; v6-mixed-flower-oilseed 11 pass |
| prompt_results/agent-readiness-v6/movement-certificate-farmer | done | 2026-12-31 14:04 | 2026-12-31 14:15 | 13/13 | MC-1..13 fixed; v6-movement-certificate 20 pass |
| prompt_results/agent-readiness-v6/negotiated-sale-and-lease-marketer-farmer | done | 2026-12-31 14:17 | 2026-12-31 14:24 | 8/8 | NEG-02..09 fixed; v6-negotiated-marketer 16 pass |
| prompt_results/agent-readiness-v6/neighbour-standing-complaint-farmer | done | 2026-12-31 14:26 | 2026-12-31 14:32 | 9/9 | NSC6-01..09 fixed; v6-neighbour-complaint 12 pass |
| prompt_results/agent-readiness-v6/nitrogen-mrtn-steward-farmer | done | 2026-12-31 14:34 | 2026-12-31 14:45 | 5/5 | N29-R1/V29-04/M1/M2/L1 fixed; v6-nitrogen-mrtn 7 pass |
| prompt_results/agent-readiness-v6/non-crop-asset-insurance-farmer | done | 2026-12-31 14:47 | 2026-12-31 15:04 | 11/11 | NCA-01..10 + INS-02 fixed; v6-noncrop 19 pass |
| prompt_results/agent-readiness-v6/npc-competitor-benchmark-farmer | done | 2026-12-31 15:06 | 2026-12-31 15:13 | 4/4 | NPC-01/03/04/05 fixed (02 resolved); v6-npc-benchmark 6 pass |
| prompt_results/agent-readiness-v6/paid-information-portfolio-farmer | done | 2026-12-31 15:15 | 2026-12-31 15:31 | 5/5 | F110-01/03/04/05 + INF-02 fixed; v6-paid-info 12 pass |
| prompt_results/agent-readiness-v6/pasture-grazing-lease-farmer | done | 2026-12-31 15:33 | 2026-12-31 15:43 | 15/15 | F1..F15 fixed; v6-pasture-grazing-lease 18 pass |
| prompt_results/agent-readiness-v6/perennial-orchard-vineyard-farmer | done | 2026-12-31 15:45 | 2026-12-31 15:53 | 12/12 | F-01..F-12 fixed; v6-perennial-orchard 12 pass |
| prompt_results/agent-readiness-v6/planting-window-farmer | done | 2026-12-31 15:55 | 2026-12-31 15:58 | 3/3 | F28-A/L-01/L-02 fixed; v6-planting-window 5 pass |
| prompt_results/agent-readiness-v6/pollination-service-apiary-farmer | done | 2026-12-31 16:00 | 2026-12-31 16:15 | 6/6 | PS-01..06 fixed; v6-pollination-apiary 7 pass |
| prompt_results/agent-readiness-v6/precision-agronomy-farmer | done | 2026-12-31 16:17 | 2026-12-31 16:31 | 11/11 | F08-01/PA-03/PA6-01..08 fixed; v6-precision-agronomy 13 pass |
| prompt_results/agent-readiness-v6/preventive-herd-health-farmer | done | 2026-12-31 16:33 | 2026-12-31 16:45 | 14/14 | PHH-1..16 fixed; v6-preventive-health 29 pass |
| prompt_results/agent-readiness-v6/price-forecast-marketer-farmer | done | 2026-12-31 16:47 | 2026-12-31 17:09 | 9/9 | PFM-02..14 fixed; v6-price-forecast 12 pass |
| prompt_results/agent-readiness-v6/processing-auction-market-farmer | done | 2026-12-31 17:11 | 2026-12-31 17:18 | 2/2 | PA-01/PA-02 fixed; v6-processing-auction 11 pass |
| prompt_results/agent-readiness-v6/pure-tenant-farmer | done | 2026-12-31 17:20 | 2026-12-31 17:38 | 11/11 | PTF-01..11 fixed; pure-tenant-farmer-v6 11 pass |
| prompt_results/agent-readiness-v6/ration-fcr-farmer | done | 2026-12-31 17:40 | 2026-12-31 17:59 | 10/10 | RF-02..11 fixed; v6-ration-fcr 14 pass |
| prompt_results/agent-readiness-v6/records-logbook-farmer | done | 2026-12-31 18:01 | 2026-12-31 18:10 | 8/8 | F-38-1..9 fixed; v6-records-logbook 13 pass |
| prompt_results/agent-readiness-v6/regenerative-no-till-cover-crop-farmer | done | 2026-12-31 18:12 | 2026-12-31 18:18 | 7/7 | F22-01..07 fixed; v6-regenerative 11 pass |
| prompt_results/agent-readiness-v6/reputation-as-collateral-farmer | done | 2026-12-31 18:20 | 2026-12-31 18:27 | 7/7 | REP-01..07 fixed; v6-reputation 21 pass |
| prompt_results/agent-readiness-v6/resilient-power-automation-farmer | done | 2026-12-31 18:29 | 2026-12-31 18:36 | 8/8 | F-01..F-08 fixed; v6-resilient-power 10 pass |
| prompt_results/agent-readiness-v6/risk-first-insurance-farmer | done | 2026-12-31 18:38 | 2026-12-31 18:51 | 10/10 | F-RF-01..10 fixed; risk-first-insurance-v6 14 pass |
| prompt_results/agent-readiness-v6/root-crop-storage-farmer | done | 2026-12-31 18:53 | 2026-12-31 19:04 | 14/14 | F24-02..15 fixed; root-crop-v6 19 pass |
| prompt_results/agent-readiness-v6/rotation-planner-farmer | done | 2026-12-31 19:06 | 2026-12-31 19:14 | 14/14 | R-01..R-14 fixed; v6-rotation-planner 17 pass |
| prompt_results/agent-readiness-v6/routine-procedures-farmer | done | 2026-12-31 19:16 | 2026-12-31 19:26 | 6/6 | RP-02..07 fixed; v6-routine-procedures 14 pass |
| prompt_results/agent-readiness-v6/seasonal-hiring-farmer | done | 2026-12-31 19:28 | 2026-12-31 19:37 | 6/6 | F-01..F-06 fixed; v6-seasonal-hiring 9 pass |
| prompt_results/agent-readiness-v6/seed-production-farmer | done | 2026-12-31 19:39 | 2026-12-31 19:47 | 13/13 | SP-C1..12 fixed; v6-seed-production 8 pass |
| prompt_results/agent-readiness-v6/seed-supply-refuge-farmer | done | 2026-12-31 19:49 | 2026-12-31 20:04 | 15/15 | SSR-01..15 fixed; v6-seed-supply-refuge 27 pass |
| prompt_results/agent-readiness-v6/seedbed-plant-population-farmer | done | 2026-12-31 20:06 | 2026-12-31 20:17 | 12/12 | F-SP-01..12 fixed; v6-seedbed-population 12 pass |
| prompt_results/agent-readiness-v6/small-ruminant-sheep-lamb-farmer | done | 2026-12-31 20:20 | 2026-12-31 20:25 | 7/7 | F12-03..09 fixed; v6-small-ruminant 14 pass |
| prompt_results/agent-readiness-v6/solo-diy-farmer | blocked | 2026-12-31 20:27 | 2026-12-31 20:41 | 6/7 | SOLO-02/04..08 fixed (7 tests pass); SOLO-01 365-day reference artifact env-blocked (180s timeout, exit 124) |
| prompt_results/agent-readiness-v6/specialist-consultant-second-opinion-farmer | done | 2026-12-31 20:43 | 2026-12-31 20:52 | 8/8 | F111-01..10 fixed; v6-specialist-consultant 6 pass |
| prompt_results/agent-readiness-v6/species-chore-steward-farmer | done | 2026-12-31 20:54 | 2026-12-31 21:02 | 13/13 | SC-01..13 fixed; v6-species-chore 25 pass |
| prompt_results/agent-readiness-v6/spray-ticket-writer-farmer | done | 2026-12-31 21:04 | 2026-12-31 21:13 | 14/14 | ST-01..14 fixed; v6-spray-ticket 13 pass |
| prompt_results/agent-readiness-v6/sprayer-hygiene-farmer | done | 2026-12-31 21:15 | 2026-12-31 21:23 | 13/13 | SH-01..13 fixed; v6-sprayer-hygiene 15 pass |
| prompt_results/agent-readiness-v6/supplier-standing-shock-hedger-farmer | done | 2026-12-31 21:25 | 2026-12-31 21:29 | 8/8 | SSH-01..08 fixed; v6-supplier-standing 9 pass |
| prompt_results/agent-readiness-v6/swine-pork-farmer | done | 2026-12-31 21:31 | 2026-12-31 21:37 | 9/9 | F-01..F-09 fixed; v6-swine-pork 18 pass |
| prompt_results/agent-readiness-v6/tax-aware-farmer | done | 2026-12-31 21:39 | 2026-12-31 21:50 | 11/11 | TAX-AF-01..11 fixed; tax-aware-v6 19 pass |
| prompt_results/agent-readiness-v6/three-enterprise-shared-capacity-farmer | done | 2026-12-31 21:52 | 2026-12-31 22:03 | 6/6 | TESC-01..06 fixed; v6-three-enterprise 12 pass |
| prompt_results/agent-readiness-v6/tile-drainage-farmer | done | 2026-12-31 22:05 | 2026-12-31 22:17 | 11/11 | TD-01..11 fixed; tile-drainage-v6 11 pass |
| prompt_results/agent-readiness-v6/transplant-nursery-farmer | done | 2026-12-31 22:19 | 2026-12-31 22:24 | 10/10 | F102-02..11 fixed; v6-transplant-nursery 15 pass |
| prompt_results/agent-readiness-v6/value-added-direct-marketing-farmer | done | 2026-12-31 22:26 | 2026-12-31 22:33 | 9/9 | VA-01..09 fixed; v6-value-added 7 pass |
| prompt_results/agent-readiness-v6/variety-selection-farmer | done | 2026-12-31 22:35 | 2026-12-31 22:51 | 11/11 | VS-01/F-VS-01..10 fixed; v6-variety-selection 15 pass; SSR-14 stale contract updated |
| prompt_results/agent-readiness-v6/verification-ready-farmer | done | 2026-12-31 22:53 | 2026-12-31 23:00 | 16/16 | VRF-01..16 fixed; v6-verification-ready 10 pass |
| prompt_results/agent-readiness-v6/vertebrate-pest-farmer | done | 2026-12-31 23:02 | 2026-12-31 23:11 | 8/8 | M-62-1/VP-62-1..7 fixed; v6-vertebrate-pest 9 pass |
| prompt_results/agent-readiness-v6/weed-program-farmer | done | 2026-12-31 23:13 | 2026-12-31 23:18 | 5/5 | F-41-1..5 fixed; v6-weed-program 13 pass |
| prompt_results/agent-readiness-v6/welfare-premium-farmer | done | 2026-12-31 23:20 | 2026-12-31 23:29 | 11/11 | WPF-01..11 fixed; v6-welfare-premium 17 pass |
| prompt_results/agent-readiness-v6/worker-safety-ppe-farmer | done | 2026-12-31 23:31 | 2026-12-31 23:36 | 8/8 | F-01..08 fixed; v6-worker-safety 4 pass |

## Post-completion verification (2027-01-01)

- Re-ran all 113 v6 regression test files (1580 tests before reconciliation): 50 failing assertions across ~27 files in the first pass.
- Cross-report reconciliation resolved every failure: stale test fixtures/expectations were updated to the corrected contracts (e.g. delivery-enforced `sell_spot`, `ZONE_NOT_MATURE` gates, substitute-recovery arithmetic, FSA calibrated window, catalog CRP eligibility), and genuine source regressions were fixed (pest-buyer gate ordering, finished-carcass welfare parity, optional `verification.outcomes` guard, flower-cooler owner-hour clamp, `TRANSPLANT_WEATHER_KILLED` code, loan deadline enabling tool, and a circular-import TDZ in `validity/baselines.ts`).
- Final targeted re-run of the v6 suites: **1575 pass / 0 fail across 112 files**. The remaining file (`tests/unit/v6-counterfactual-docs.test.ts`) passes all fast tests; its 25-lane pricing test exceeds the 20-minute per-test timeout in this container (~22.5 min); the previously failing lane (`v6-spray-ticket-strict-mode-farmer`) was verified individually after the logic fix.
- Additional stale cross-report tests fixed: `tests/unit/w2-compliance.test.ts` (5 pass), `tests/unit/waste-collection-year-aware.test.ts` (5 pass), `tests/unit/final-finance-schema-deadlines.test.ts`, `tests/unit/final-cross-observation.test.ts`.
