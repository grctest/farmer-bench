# Gate 7 — Recoverable at real cost

Run identity: seed `1`, ruleset `standard`, standard opening, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Runtime **not re-probed**.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `irrigate_field` (`field-work.ts:470`), `fertilise_field` (`:589`), `manage_bees` (`lat.md/tool-plumbing.md`), `plant_field` replant (`registry-work-order-planting.ts:794-804`), `harvest_field` later window, `manage_storage` `hold_flowers` (`storage.ts:2348`), `build_structure` `flower_cooler` (`structures.ts:383-443`), `repair_structure` (`machinery-repair.ts:502`), `sell_direct` `flower_cull` (`market-channels.ts:466`), donation/processing cull exits (`community.ts:226-265`, `value-added-processing.ts:39-82`). |
| Registration / availability predicate | `TOOL_REGISTRY` superset (`registry.ts:844`); all listed entries are provider-visible; `repair_structure` requires a completed construct order on the structure (`machinery-repair.ts:536-561`). |
| Handler | `holdFlowers` (`storage.ts:1758`), `flowerCoolingGate`/`flowerCoolerCapacityGate` (`infrastructure-assets.ts:435,506`), `buildFlowerCoolerStructure` (`:578`), `disposeFlowerLot` (`flower-enterprise.ts:680`), `settleFloristDemand` (`:470`), `postFlowerCutLabour` (`labor.ts:253`). |
| Engine mutation | Cooler build posts $4,000 capital and appends the structure/asset (`infrastructure-assets.ts:592-641`); holding writes structure/setpoints (`storage.ts:1826-1843`); disposal removes bunches and posts a loss (`flower-enterprise.ts:710-744`). Re-cooling changes no grade. |
| Scheduler / Night caller | Night decay keeps running after recovery (`agronomy.ts:2196`); cooler cost posts nightly (`market-system.ts:551`). |
| Persisted state | Structure/asset condition, lot holding stamps, grade/vase life, ledger. |
| Observation / alert | Cooler alerts name `hold_flowers`/`sell_product` (`observe-alerts.ts:2666-2705`); expiry notice names `sell_direct`; enterprise enabling tools (`flower-enterprise.ts:966`). |
| Recovery action | See tuple; each is bounded (one posting per key/day) and charged once. |
| Buyer / disposal gate | Recovered lots still settle through persisted grade; cull exits pay 25 ¢/bunch disposal or the cull channel's -60 %. |
| Ledger / NAV settlement | Balanced entries for build, daily operating cost, cut labour, disposal; `onceKey` dedupe on cooler operating cost (`infrastructure-assets.ts:676-717`). |
| Exact source symbol | `infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC`; `flower-enterprise.ts#FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH`. |
| Evidence class | source-verified; committed-artifact for the tool map. |

## Recovery that works (pass)

- **Cooler build** is a paid, one-time capital action with a fixed id, published cost, 24 owner hours, 2,400-bunch capacity and 3.5 °C/92.5 % setpoints; a duplicate is refused (`structures.ts:383-443`).
- **Holding** is capacity-bounded, idempotent for an already-held lot, and ignores caller setpoints/grade/price (`storage.ts:1792-1821`).
- **Cull disposal** is bounded, idempotent by lot removal, and posts 25 ¢/bunch to `losses`/`cash` with no revenue (`flower-enterprise.ts:680-745`). Donation, processing and forced-sale exits route cull lots to the same paid authority instead of minting standing or value (`community.ts:251-263`, `value-added-processing.ts:64-80`, `market-channels.ts:234-246`).
- **Re-cutting** a later window is reachable and does not restore prior grade history; the new lot is graded from the newly accumulated stand quality.
- **Recovery never restores full grade for free.** `advanceFlowerQuality` is monotone and cannot raise a grade (`flower-quality.ts:187-208`); holding only changes the decay rate.

## Recovery that is charged without effect, or blocked (failures)

1. **Irrigation, N and hives on zoned stands are charged but cannot change the stand.** Because `advanceAllZones` receives no quality channels (`agronomy.ts:2124-2170`), water and nutrient quality are 1 regardless of soil or application, and pollination is never computed. The agent pays for water, fertilizer or bees and the consequential state stays neutral. This is exactly the anti-disappearance fail "charge for a recovery action while leaving the consequential state unchanged". See F1.
2. **Cooler repair does not help whole-field stamped lots.** Their holding mode never reads the structure (`crop-completion.ts:1542-1549`, `crop-quality.ts:1296-1332`), so paying to repair the cooler changes nothing about their decay or sale grade. See F2.
3. **`repair_structure` is gated behind an unadvertised construct order.** The cooler build path creates no construct work order and does not set `constructReady` (`infrastructure-assets.ts:578-641`), while repair requires `constructReady === true` plus a completed `construct_structure` order bound to a loader (`machinery-repair.ts:522-561`). The `flowerCoolingGate` refusal advertises only `repair_structure` (`infrastructure-assets.ts:462-470`), so the agent must discover `start_work_order`/`activate_work_order` on the existing structure first. This is material agent friction, not an impossibility.
4. **A settlement is not a recovery of value.** Partially settling a lot destroys the remainder as `cull` while keeping its old value (`flower-enterprise.ts:588-613`); the "recovery" of selling reduces realisable value far more than the cash received.

## Verdict

**Partially functional.** Cooler build, holding, disposal and re-cut are real, bounded and charged once, and never restore grade for free. Water/N/hive recovery has no consequence on zoned stands, cooler repair is irrelevant to whole-field lots and hidden behind an extra construct step, and partial settlement destroys value.
