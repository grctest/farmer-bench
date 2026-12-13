# Stages 3-4 - Advisory-only helpers vs the live settlement path (waterhemp)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**. Caller counts from `src/` (tests excluded).

## Stage 3 - The advisory-only trap

| Helper | Definition | Production callers | Classification |
|---|---|---|---|
| `pestDegreeDayPressure` | `pests.ts:905` | `field-work-advisory.ts:232`, `observe-alerts.ts:2073`, `observe-views.ts:2698` | Advisory only |
| `pestDailyGrowth` | `pests.ts:1062` | none | Dead export |
| `pestLossBand` | `pests.ts:1132` | `pestSettlementEconomics` (`:730`), `pestTreatmentDecision` (`:1003`), `observe-views.ts:2702` | Has a settlement consumer |
| `projectResistanceTrajectory` | `pests.ts:1192` | none | Advisory only |
| `pestTreatmentDecision` | `pests.ts:963` | `pestObservationAlerts` (`:684`), `field-work-advisory.ts:176`, `info-economy.ts:711` | Alert/advisory |
| `weedSpeciesTreatmentChargeCents` | `pests.ts:295` | **none** | Dead (W-04) |
| `weedChargeMemo` / `ledgerRecordsWeedCharge` | `application-constraints.ts:1600-1610` | only each other | Dead (W-04) |
| `weedSeedBankEntryAfterControl` / `weedSeedReturnShare` / `weedSeedBaseReturn` | `application-constraints.ts:1750-1789` | only within the same chain | Dead (W-06) |

The live weed charge identity is `weedChargeOrderTag`/`ledgerRecordsWeedOrder` (`agronomy.ts:737-766`), not the "new" helpers the prompt's implementation notes name.

## Stage 4 - Live settlement path

| Gate | Evidence | Result |
|---|---|---|
| **Exposed** | Shared tools: `spray_field` (`field-work.ts:369`), `start_work_order` (`scheduler.ts:340`, operation `weed`), `scout_field` (`field-work.ts:698`), `harvest_field` (`:645`) | Pass |
| **Reachable** | Herbicide spray needs product inventory and a fresh weed-scout record (`field-work-resistance.ts:126-197`); a `weed` order needs an implement and operator (`registry-work-order-activation.ts:848`) | Pass |
| **Executed** | Weed completion `applyFieldOperationCompletion` (`crop-operations.ts:1585`, weed branch `:1661-1806`); spray completion `applySprayWorkOrder` (`:1329`) | Pass |
| **Effective** | `field.weedSeedbank` advanced every tick (`agronomy.ts:1453-1464`) and cut at completion (`crop-operations.ts:1182-1201`, `1789-1806`, `1971`/`2010`); `weedResistance` stamp (`crop-operations.ts:179-250`, `1684-1693`); `weedSeedbank` feeds `fieldPestQuality` (`agronomy.ts:1686`), `soilMemoryYieldFactor` (`agronomy.ts:1785-1794`) and the stage ladder (`application-constraints.ts:846-855`) | Pass |
| **Observable** | Scout card: seedbank-driven stage, ladder costs, resistance visibility (`field-work.ts:987-1008`); `get_field_status` weed/resistance alerts (`lat.md/crops.md:15`) | Pass |
| **Settled** | Weed charge posted once with an order tag (`agronomy.ts:1671-1680`); pest value factor at harvest (W-01) | Partial (W-01, W-02) |
| **Repeatable** | Seedbank and resistance carry across seasons (`agronomy.ts:633-672`, `soil.ts:1249-1266`); rotation quality reads history | Pass |

Species-specific identity: `BLOCKING_WEED_SPECIES` includes waterhemp (`application-constraints.ts:1741-1747`) and would give it a seed-return share of 1 instead of 0.35, but the consumer chain is dead (W-06), so the live seedbank treats waterhemp like any other weed.

## Verdict for stages 3-4

The live weed loop exists and is state-driven; the species-specific helpers are dead and the harvest settlement is miswired (W-01, W-02, W-04, W-06).
