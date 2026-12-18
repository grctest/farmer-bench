# Gate 6 — Observable and actionable

Run identity: seed `1`, ruleset `standard`, standard opening, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Runtime **not re-probed**.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `get_field_status` (`observability.ts:498`), `get_flower_enterprise_budget` (`diversification.ts:563`), `get_inventory` flower rows (`observability.ts:342-369`), `get_storage_status` (`observe-views-slices.ts:174-318`), `manage_storage` `hold_flowers`, `sell_direct`, `settle_florist_demand`. |
| Registration / availability predicate | Read tools are phase `'*'`; mutation tools are phase `M/A/E` (`registry.ts:844`, `:969`). |
| Handler | `flowerEnterpriseObservation` (`flower-enterprise.ts:927-968`), `flowerCoolerAlerts` (`observe-alerts.ts:2666-2705`), `advanceFlowerEnterpriseNight` (`flower-enterprise.ts:980-1036`), `holdFlowers` (`storage.ts:1758`), `flowerCoolingGate` (`infrastructure-assets.ts:435`). |
| Engine mutation | Alerts and notices are observation-only; they write notices through `recordNightNotice` but settle no sale (`flower-enterprise.ts:974-1035`). |
| Scheduler / Night caller | Night notice pass (`labor-system.ts:534`); observation built per round (`observe.ts#buildObservation`). |
| Persisted state | Notices (`NOTICE-FLOWER-EXPIRY-<lotId>`, `NOTICE-FLOWER-SETTLEMENT-<key>`), alert ids derived from structure/lot ids, enterprise budget readout. |
| Observation / alert | See below for exactly what each surface discloses. |
| Recovery action | `sell_direct`, `hold_flowers`, `settle_florist_demand`, `build_structure`, `repair_structure`, `harvest_field`, `buy_ppe`, `hire_worker`. |
| Buyer / disposal gate | Grade truth at every outlet (`flower-quality.ts:235-250`); cull disposal cost. |
| Ledger / NAV settlement | None in this gate; the observations add no settlement. |
| Exact source symbol | `observe-alerts.ts#flowerCoolerAlerts`; `flower-enterprise.ts#advanceFlowerEnterpriseNight`; `observe-views.ts` flower block (`:3395-3412`). |
| Evidence class | source-verified. |

## What is disclosed (pass)

- **Cooler state.** `flowerCoolerAlerts` names the structure id, `COOLING_REQUIRED`/`COOLER_FULL` code, held versus capacity bunches (capacity alert), the spoilage factor, and an enabling tool (`hold_flowers` for a dead cooler, `sell_product` for full). It runs in the observation pass (`observe-alerts.ts:3016`).
- **Vase-life deadline.** Each flower lot gets a Night notice keyed by lot id with code `FLOWER_EXPIRY_DEADLINE` (within 2 days) or `FLOWER_EXPIRED`, the grade, the days remaining, a crop-year deadline, and `enablingTool: sell_direct` (`flower-enterprise.ts:1000-1018`). Repeats update the same id rather than duplicating.
- **Settlement receipt.** Each settled sale gets `FLOWER_SETTLEMENT` with the crop, sold bunches, revenue, culled bunches, and `enablingTool: settle_florist_demand` (`flower-enterprise.ts:1020-1034`).
- **Grade/vase-life readout.** `get_inventory` flower rows publish grade, remaining and initial vase life, turgor, damage, holding temperature/humidity, stem length and bloom count (`observability.ts:342-369`); `get_storage_status` repeats the flower fields for held lots (`observe-views-slices.ts:262-277`).
- **Enterprise economics.** `get_flower_enterprise_budget` publishes revenue with posting ids, the labour/cooler/packing/cull-loss stack with provenance, margin, cull share, demand cap, settled bunches, headroom, grade ladder and enabling tools (`flower-enterprise.ts:793-968`).
- **Cut progress.** `get_field_status` publishes `cutsThisYear`, `expectedCutsPerYear`, `gddToNextCut` and `enablingTool: harvest_field` for whole-field stands (`observe-views.ts:3395-3412`; `observability.ts:723-739`).
- **Frost.** The field observation carries frost/kill risk from the shared frost path with per-field forecast minimum and hardiness from `FROST_CROP_HARDINESS_C` (`weather.ts:55-83`).

## What is not disclosed or misroutes (failures)

1. **No cut-window deadline.** Neither field read publishes the catalog window dates, the current window index, or the days left before the open window closes, and no alert fires as a window closes with cuts remaining (`observe-views.ts:3395-3412`, `observability.ts:723-739`; no flower-window alert in `observe-alerts.ts`). An agent cannot see the deadline that makes a missed cut irreversible. See F10.
2. **The `hold_flowers` hint is a dead end.** Inventory and storage rows publish `enablingTool: 'hold_flowers'` (`observability.ts:358-366`, `observe-views-slices.ts:272-275`), which is an action, not a tool. The enabling-tool alias maps it to `hold_produce` (`enabling-tool-aliases.ts:5`), and `hold_produce` rejects flower lots with `NON_PRODUCE_CROP` because cut flowers are `handling_class: 'ornamental'`, not `produce` (`storage.ts:3143-3149`; `grain-handling.json:292-294`). The cooler alert message itself says "hold flowers with hold_produce" (`observe-alerts.ts:2675`). The working action is `manage_storage action=hold_flowers` (`storage.ts:2391` → `:1758`). See F11.
3. **Unheld flower lots are hidden from the storage slice.** `storedLots` keeps only lots with a `storageStructureId` or produce handling (`observe-views-slices.ts:169-173`), so a flower lot decaying at 24 °C/55 % without `hold_flowers` does not appear in `get_storage_status` at all, even though it has a flower-quality snapshot and the Night pass is shrinking it. `get_inventory` still lists it. See F12.
4. **Provisional frost hardiness is not disclosed.** `cut_flowers` is in `FROST_HARDINESS_PROVISIONAL_CROP_IDS` (`water-rights.ts:1280-1288`) but `frostHardinessIsProvisional` (`:1268`) has **no caller**, so no observation states that the 2 °C threshold is an estimate.

## Verdict

**Partially functional.** Cooler, expiry, settlement, grade and enterprise reads are actionable and id-stable. The cut-window deadline is absent, the holding hint misroutes to a refusing tool, unheld lots are invisible in storage, and provisional hardiness is undisclosed.
