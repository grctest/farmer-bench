# Gate 01 — Triggerable and reachable

Public seeding, cutting, baling and sale paths reach late seeding, winterkill, skipped/late cuts, rain on windrow, wet baling and buyer rejection.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Late seeding into cold fall (plant_crop) — gate focus: seeding/cutting reachability | source-verified — establishment factor prices poor root reserves | `src/farmbench/engine/crop-quality.ts#alfalfaEstablishmentFactor` |
| Cutting / baling loop | source-verified — forage cutter loop owns cut quality | `src/farmbench/engine/forage.ts` + catalog `forage_cutter` |
| Stand-age decay | source-verified — 8%/yr decay to 0.65 floor | `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor` |
| Forage quality | source-verified — age/cut/rain degrade persisted grade | `src/farmbench/engine/crop-quality.ts#alfalfaForageQuality` |
| Wet-bale refusal gate | source-verified — above-22% bales refuse at sale | `src/farmbench/engine/forage.ts#haySiloHeatingRisk` + `#forageLotSaleBlockReason` (`WET_BALING_COMBUSTION_RISK`), shares `storage-logistics.ts#siloHeatingRisk` predicate |
| Mycotoxin / moisture pricing | source-verified — live callers in sale, logistics and observe paths | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` via `tools/registry/market-channels.ts`, `logistics.ts`, `markets-tool-sell-spot.ts`, `observe-views.ts` |
| Rotation legacy | source-verified — +2% quality credit to eligible successor | `src/farmbench/engine/crop-quality.ts#rotationQualityCreditEligibleSuccessor` + `#rotationPathogenPressure` |
| Stand value | source-verified — perennial value decays with age | `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents` |
| Termination path | source-verified — alfalfa in termination set | `src/farmbench/tools/registry-work-orders.ts#COVER_TERMINATION_CROP_IDS` covers `alfalfa`; `intercropping.ts#terminateIntercrop` |
| Ledger / NAV + invariants | source-verified — once-only posting, dual NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `scoring.ts#computeNav` / `#forcedLiquidationNav`, `state/invariants.ts#assertStateInvariants` |

Verdict: Fully functional

Evidence class: source-verified
