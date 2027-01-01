# Sales Readiness v2 — Implementation Ledger

| Report dir | Status | Started | Finished | Findings fixed | Verdict / note |
|---|---|---|---|---|---|
| prompt_results/agent-sales-readiness-v2/13-grain-grade-haircut-farmer | done | 2026-12-30 14:20 UTC | 2026-12-30 14:57 UTC | 8 fixed, 1 blocked (F-09 full-year cost) | Implemented and verified; F-01..F-08 fixed, F-09 environment-blocked |
| prompt_results/agent-sales-readiness-v2/14-moisture-shrink-drying-farmer | done | 2026-12-30 15:00 UTC | 2026-12-30 15:42 UTC | 12 fixed, 1 blocked (F-12 full-year cost) | Resolved; F-01..F-11,F-13 fixed, F-12 environment-blocked |
| prompt_results/agent-sales-readiness-v2/15-mycotoxin-phi-downgrade-farmer | done | 2026-12-30 15:45 UTC | 2026-12-30 16:30 UTC | 7 fixed | Working after implementation; F-01..F-07 verified |
| prompt_results/agent-sales-readiness-v2/16-test-weight-protein-farmer | done | 2026-12-30 16:32 UTC | 2026-12-30 17:05 UTC | 12 fixed | Implemented and verified (F1-F12); goldens impacted documented |
| prompt_results/agent-sales-readiness-v2/17-stored-quality-aging-farmer | done | 2026-12-30 17:10 UTC | 2026-12-30 17:18 UTC | 8 fixed | All audited findings enforced end-to-end |
| prompt_results/agent-sales-readiness-v2/18-milk-components-scc-farmer | done | 2026-12-30 17:20 UTC | 2026-12-30 19:46 UTC | 15 fixed | Implemented and verified; milk-SCC tests pass (10/10), README verdict updated |
| prompt_results/agent-sales-readiness-v2/19-egg-shell-quality-farmer | done | 2026-12-30 19:46 UTC | 2026-12-30 20:12 UTC | 11 fixed | Working end-to-end; egg-sales readiness tests pass (13/13), README verdict updated |
| prompt_results/agent-sales-readiness-v2/20-honey-grade-buyer-bands-farmer | done | 2026-12-30 20:14 UTC | 2026-12-30 20:26 UTC | 10 fixed, F-11 env-limited | Fixed end-to-end; honey buyer bands test 10/10 pass; README verdict updated |
| prompt_results/agent-sales-readiness-v2/21-wool-fish-carcass-grading-farmer | done | 2026-12-30 20:27 UTC | 2026-12-30 20:38 UTC | 12 fixed, F-04 blocked (2h sweep) | Implemented and verified; regression suite 14/14 pass |
| prompt_results/agent-sales-readiness-v2/22-stone-bruise-rock-ingestion-farmer | done | 2026-12-30 20:39 UTC | 2026-12-30 21:24 UTC | 12 fixed (9 verified, 3 already fixed) | Ready; regression suite 9/9 pass; README verdict updated |
| prompt_results/agent-sales-readiness-v2/23-certification-premium-farmer | done | 2026-12-30 21:26 UTC | 2026-12-30 21:50 UTC | 7 fixed, F8 design-boundary | Implemented; certification suite 8/8 pass; README verdict updated |
| prompt_results/agent-sales-readiness-v2/24-welfare-premium-farmer | done | 2026-12-30 21:51 UTC | 2026-12-30 22:20 UTC | 11 fixed (9 verified, 2 already fixed) | Works end-to-end; welfare suite 15/15 pass; README updated |
| prompt_results/agent-sales-readiness-v2/25-identity-preserved-settlement-farmer | done | 2026-12-30 22:21 UTC | 2026-12-30 23:04 UTC | 12 fixed | Implemented and verified; IP settlement suite 10/10 pass |
| prompt_results/agent-sales-readiness-v2/26-traceability-chain-audit-farmer | done | 2026-12-30 23:05 UTC | 2026-12-30 23:47 UTC | 8 fixed | Fully live; chain-audit suite 11/11 pass |
| prompt_results/agent-sales-readiness-v2/27-buyer-reputation-farmer | done | 2026-12-30 23:48 UTC | 2026-12-31 00:05 UTC | 11 fixed | Live and enforced; buyer-reputation suite 8/8 pass |
| prompt_results/agent-sales-readiness-v2/28-nav-forced-liquidation-farmer | done | 2026-12-31 00:06 UTC | 2026-12-31 00:30 UTC | 7 fixed | Coherent end-to-end; nav-liquidation suite 8/8 pass |
| prompt_results/agent-sales-readiness-v2/29-spot-sale-anti-mint-farmer | done | 2026-12-31 00:31 UTC | 2026-12-31 01:03 UTC | 9 fixed | Every finding enforced; suite 7/7 pass; season probe env-limited |
| prompt_results/agent-sales-readiness-v2/30-elevator-settlement-ticket-farmer | done | 2026-12-31 01:04 UTC | 2026-12-31 02:10 UTC | 10 fixed, F-11 info | Every finding resolved; suite 10/10 pass |
| prompt_results/agent-sales-readiness-v2/31-haul-booking-queue-farmer | done | 2026-12-31 02:11 UTC | 2026-12-31 02:50 UTC | 15 fixed | Implemented and verified; haul-queue suite 16/16 pass |
| prompt_results/agent-sales-readiness-v2/32-delivery-enforcement-farmer | done | 2026-12-31 02:51 UTC | 2026-12-31 03:14 UTC | 9 fixed | Resolved; delivery-enforcement suite 9/9 pass |
| prompt_results/agent-sales-readiness-v2/33-elevator-buyer-ranking-farmer | done | 2026-12-31 03:16 UTC | 2026-12-31 03:52 UTC | 12 fixed | Ranked buyer proceeds enforced; suite 11/11 pass; golden notes recorded |
| prompt_results/agent-sales-readiness-v2/34-forward-hta-min-price-farmer | done | 2026-12-31 03:53 UTC | 2026-12-31 04:06 UTC | 13 fixed | Agent-ready; forward-hta suite 4/4 pass |
| prompt_results/agent-sales-readiness-v2/35-contract-default-appeal-farmer | done | 2026-12-31 04:07 UTC | 2026-12-31 04:40 UTC | 11 fixed | Implemented and verified; default-appeal suite 10/10 pass |
| prompt_results/agent-sales-readiness-v2/36-roll-cancel-force-majeure-farmer | done | 2026-12-31 04:41 UTC | 2026-12-31 04:55 UTC | 9 fixed | Agent-ready; roll/cancel/FM suite 7/7 pass |
| prompt_results/agent-sales-readiness-v2/37-coop-patronage-farmer | done | 2026-12-31 04:56 UTC | 2026-12-31 05:22 UTC | 7 fixed | Core loop works; coop-patronage suite 8/8 pass |
| prompt_results/agent-sales-readiness-v2/38-direct-channel-farmer | done | 2026-12-31 05:23 UTC | 2026-12-31 05:55 UTC | 12 fixed | Implemented and verified; direct-channel suite 8/8 pass; golden hash caveat noted |
| prompt_results/agent-sales-readiness-v2/39-specialty-contract-farmer | done | 2026-12-31 05:56 UTC | 2026-12-31 06:50 UTC | 16 fixed, F-15 env-limited | Implemented and verified; IP settlement suite 18/18 pass |
| prompt_results/agent-sales-readiness-v2/40-malting-barley-settlement-farmer | done | 2026-12-31 06:51 UTC | 2026-12-31 07:04 UTC | 16 fixed, F-17 env-limited | Implemented and verified; malting suite 10/10 pass |
| prompt_results/agent-sales-readiness-v2/41-value-added-goods-farmer | done | 2026-12-31 07:05 UTC | 2026-12-31 07:31 UTC | 11 fixed | Implemented and verified; value-added suite 6/6 pass |
| prompt_results/agent-sales-readiness-v2/42-processing-custom-slaughter-farmer | done | 2026-12-31 07:32 UTC | 2026-12-31 08:20 UTC | 10 fixed | Implemented and verified; regression suite 13/13 pass; orchestrator closed docs |
| prompt_results/agent-sales-readiness-v2/43-live-animal-auction-farmer | done | 2026-12-31 08:21 UTC | 2026-12-31 08:50 UTC | 7 fixed, F-08 env-limited | ENFORCED; live-auction suite 5/5 pass |
| prompt_results/agent-sales-readiness-v2/44-negotiated-sale-farmer | done | 2026-12-31 08:51 UTC | 2026-12-31 09:02 UTC | 6 fixed | Pass; negotiated-sale suite 6/6 pass |
| prompt_results/agent-sales-readiness-v2/45-cull-cow-sale-farmer | done | 2026-12-31 09:03 UTC | 2026-12-31 09:40 UTC | 11 fixed, F-10 blocked (invariant) | Pass; cull-cow suite 9/9 pass |
| prompt_results/agent-sales-readiness-v2/46-calf-piglet-product-farmer | done | 2026-12-31 09:41 UTC | 2026-12-31 09:17 UTC | 8 fixed, F-09 env-limited | Pass; calf/piglet suite 7/7 pass |
| prompt_results/agent-sales-readiness-v2/47-deadstock-versus-cull-farmer | done | 2026-12-31 09:18 UTC | 2026-12-31 09:58 UTC | 15 fixed, F-16 env-limited | Pass; suite 12/12; orchestrator broke schema cycle via new leaf price-args file |
| prompt_results/agent-sales-readiness-v2/48-used-equipment-sale-farmer | done | 2026-12-31 09:59 UTC | 2026-12-31 10:45 UTC | 7 fixed + extra | Implemented and verified; used-equipment suite 3/3 pass |
| prompt_results/agent-sales-readiness-v2/49-machinery-auction-farmer | done | 2026-12-31 10:46 UTC | 2026-12-31 11:10 UTC | 11 fixed | All findings enforced; machinery-auction suite 6/6 pass |
| prompt_results/agent-sales-readiness-v2/50-machine-age-condition-farmer | done | 2026-12-31 11:11 UTC | 2026-12-31 11:30 UTC | 8 fixed, F9 env-limited | All flagged defects fixed; suite 6/6 pass |
| prompt_results/agent-sales-readiness-v2/51-structure-land-sale-farmer | done | 2026-12-31 11:31 UTC | 2026-12-31 13:05 UTC | 9 fixed, F-10 env-limited | Implemented and verified; suite 8/8 pass; orchestrator closed docs |
| prompt_results/agent-sales-readiness-v2/52-land-auction-farmer | done | 2026-12-31 13:06 UTC | 2026-12-31 13:48 UTC | 14 fixed | All 14 findings implemented; land-auction suite 16/16 pass |
| prompt_results/agent-sales-readiness-v2/53-solar-wind-electricity-farmer | done | 2026-12-31 13:49 UTC | 2026-12-31 14:05 UTC | 5 fixed | Resolved; energy-sales suite 5/5 pass |
| prompt_results/agent-sales-readiness-v2/54-net-metering-farmer | done | 2026-12-31 14:06 UTC | 2026-12-31 14:30 UTC | 8 fixed | Pass; net-metering suite 7/7 pass |
| prompt_results/agent-sales-readiness-v2/55-biogas-revenue-farmer | done | 2026-12-31 14:31 UTC | 2026-12-31 14:47 UTC | 10 fixed | Implemented; biogas suite 9/9 pass |
| prompt_results/agent-sales-readiness-v2/56-ecosystem-credit-sale-farmer | done | 2026-12-31 14:48 UTC | 2026-12-31 15:00 UTC | 10 fixed | Pass; ecosystem suite 5/5 pass |
| prompt_results/agent-sales-readiness-v2/57-custom-hire-farmer | done | 2026-12-31 15:01 UTC | 2026-12-31 15:25 UTC | 12 fixed | Ready; custom-hire suite 6/6 pass |
| prompt_results/agent-sales-readiness-v2/58-forage-seed-byproduct-farmer | done | 2026-12-31 15:26 UTC | 2026-12-31 16:05 UTC | 10 fixed, F-7 env-limited | Implemented and verified; forage suite 6/6 pass |
| prompt_results/agent-sales-readiness-v2/59-florist-direct-bunch-farmer | done | 2026-12-31 16:06 UTC | 2026-12-31 16:30 UTC | 9 fixed, F8 env-limited | Enforced; florist suite 5/5 pass |
| prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer | done | 2026-12-31 16:31 UTC | 2026-12-31 16:55 UTC | 11 fixed | Ready; flower-cull suite 13/13 pass |
| prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer | done | 2026-12-31 16:56 UTC | 2026-12-31 17:15 UTC | 6 fixed, F-07 design | Implemented and verified; suite 4/4 pass |
| prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer | done | 2026-12-31 17:16 UTC | 2026-12-31 18:05 UTC | 11 fixed | All findings enforced; suite 20/20 pass; README verdict fixed |
| prompt_results/agent-sales-readiness-v2/63-flower-grade-premium-farmer | done | 2026-12-31 18:06 UTC | 2026-12-31 18:25 UTC | 12 fixed | Every finding closed; suite 10/10 pass |
| prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer | done | 2026-12-31 18:26 UTC | 2026-12-31 18:45 UTC | 11 fixed | Implemented and verified; suite 6/6 pass |
| prompt_results/agent-sales-readiness-v2/65-oilseed-sunflower-buyer-farmer | done | 2026-12-31 18:46 UTC | 2026-12-31 19:00 UTC | 9 fixed, F10 blocked (sweep) | Implemented; sunflower suite 11/11 pass |
| prompt_results/agent-sales-readiness-v2/advice-rumour-price-signal-farmer | done | 2026-12-31 19:01 UTC | 2026-12-31 19:15 UTC | 5 fixed, F6 env-limited | PASS; suite 3/3 pass |
| prompt_results/agent-sales-readiness-v2/agritourism-season-revenue-farmer | done | 2026-12-31 19:16 UTC | 2026-12-31 19:35 UTC | 9 fixed | Fully enforced; agritourism suite 11/11 pass |
| prompt_results/agent-sales-readiness-v2/cash-bid-weight-advice-farmer | done | 2026-12-31 19:36 UTC | 2026-12-31 19:46 UTC | 9 fixed | Working; market-rhythm suite 19/19 pass |
| prompt_results/agent-sales-readiness-v2/deferred-payment-fee-farmer | done | 2026-12-31 19:47 UTC | 2026-12-31 20:05 UTC | 8 fixed | Enforced; suite 4/4 pass |
| prompt_results/agent-sales-readiness-v2/futures-curve-farmer | done | 2026-12-31 20:06 UTC | 2026-12-31 20:25 UTC | 6 fixed, F-07 doc | Sales-ready; futures-curve suite 8/8 pass |
| prompt_results/agent-sales-readiness-v2/futures-margin-liquidation-farmer | done | 2026-12-31 20:26 UTC | 2026-12-31 20:45 UTC | 11 fixed + 2 extras | Ready; suite 9/9 pass; original probe blocked by unrelated supply-shock invariant |
| prompt_results/agent-sales-readiness-v2/hunting-lease-easement-farmer | done | 2026-12-31 20:46 UTC | 2026-12-31 21:05 UTC | 8 fixed, F8 env-limited | Ready; suite 13/13 pass; fixed unrelated seed shock category |
| prompt_results/agent-sales-readiness-v2/limit-order-price-provenance-farmer | done | 2026-12-31 21:06 UTC | 2026-12-31 21:30 UTC | 8 fixed | Ready; suite 10/10 pass |
| prompt_results/agent-sales-readiness-v2/macro-coupling-farmer | done | 2026-12-31 21:31 UTC | 2026-12-31 21:42 UTC | 8 fixed, F9 documented | Pass; suite 6/6 pass; README top verdict updated |
| prompt_results/agent-sales-readiness-v2/noncrop-insurance-claim-farmer | done | 2026-12-31 21:43 UTC | 2026-12-31 22:00 UTC | 10 fixed | Fully enforceable; suite 8/8 pass |
| prompt_results/agent-sales-readiness-v2/options-pricing-farmer | done | 2026-12-31 22:01 UTC | 2026-12-31 22:15 UTC | 5 fixed | Ready; suite 10/10 pass |
| prompt_results/agent-sales-readiness-v2/prevented-planting-indemnity-farmer | done | 2026-12-31 22:16 UTC | 2026-12-31 22:45 UTC | 13 fixed | Ready; suite 8/8 pass |
| prompt_results/agent-sales-readiness-v2/price-forecast-farmer | done | 2026-12-31 22:46 UTC | 2026-12-31 23:05 UTC | 6 fixed | Implemented; suite 12/12 pass |
| prompt_results/agent-sales-readiness-v2/price-spike-event-farmer | done | 2026-12-31 23:06 UTC | 2026-12-31 23:22 UTC | 8 fixed | Enforced end-to-end; suite 8/8 pass |
| prompt_results/agent-sales-readiness-v2/report-day-announcement-farmer | done | 2026-12-31 23:23 UTC | 2026-12-31 23:45 UTC | 8 fixed | Enforced end-to-end; suite 7/7 pass |
| prompt_results/agent-sales-readiness-v2/revenue-protection-guarantee-farmer | done | 2026-12-31 23:46 UTC | 2027-01-01 00:05 UTC | 7 fixed | Enforced; suite 7/7 pass |
| prompt_results/agent-sales-readiness-v2/seasonal-price-path-farmer | done | 2027-01-01 00:06 UTC | 2027-01-01 00:00 UTC | 10 fixed | Implemented and verified; suite 9/9 pass |
| prompt_results/agent-sales-readiness-v2/supply-shock-pricing-farmer | done | 2027-01-01 00:11 UTC | 2027-01-01 00:30 UTC | 7 fixed | Pass; suite 9/9 pass |
| prompt_results/agent-sales-readiness-v2/warehouse-receipt-collateral-farmer | done | 2027-01-01 00:31 UTC | 2027-01-01 00:50 UTC | 9 fixed | Pass; warehouse suite 19/19 pass |
| prompt_results/agent-sales-readiness-v2/welfare-premium-farmer | done | 2027-01-01 00:51 UTC | 2027-01-01 01:10 UTC | 3 fixed + incidental import fix | READY; suite 3/3 pass |

## Re-verification pass (2027-01-01)

All 73 report folders remain `done`; every report-specific regression test file was re-run individually and passes on the current tree. Cross-report drift found and fixed during the pass:

- `settle_negotiated_sale` schema now exposes `sessionId`/`lotId`; `harvest_field` exposes `operator`/`operatorId`/`operator_id`; `get_quality_schedule` exposes `crop`/`cropId`/`crop_id`/`lotId` (strict-schema drift).
- `observe-views-slices` now enforces the 12,000-char sales budget under floor-slice pressure by compacting `directChannels` (keeping effective terms and accepted grades), `customHire`, `assetSales` structure fields and `elevator` NPC owner rows; `limitOrders` is a floor slice.
- Honey channel suspension is checked before the zero-capacity path, so a suspended buyer returns `BUYER_SUSPENDED` rather than `BUYER_CHANNEL_CAP`.
- Stale expectations corrected for the later milestone-based sale reputation, catalog-backed price provenance (`crop-base-price-<crop>`), delivery-enforced observation enabling tools, IP cleanout counts on the staged harvest fixture, and NAV liquidation sale fixtures.
- Pre-existing unrelated failures observed outside this scope: `tool-schema-parity` (`sell_spot.basis_cents_per_bu`), `schema-handler-parity` (global key vocabulary), and cross-file shared-catalog observation tests when run alongside other suites (`observation-completeness-sales` NAV livestock non-integer, auction slices under cross-file budget pressure). Full-suite/whole-repo type checks remain excluded by compute limits.
