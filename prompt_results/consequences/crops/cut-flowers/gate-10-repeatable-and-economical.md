# Gate 10 — Repeatable and economical

Run identity: seed `1`, ruleset `standard`, standard opening, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for a second season). Runtime **not re-probed**; no probe authorized.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | Full season through `plant_field`, `harvest_field` (four windows), `manage_storage` `hold_flowers`, `sell_direct`, `settle_florist_demand`, `build_structure`, `repair_structure`, `irrigate_field`, `fertilise_field`, `end_day`. |
| Registration / availability predicate | `TOOL_REGISTRY` (`registry.ts:844`); all tools are provider-visible; no tool is flower-gated except by phase. |
| Handler | Whole-field `applyFlowerHarvestCompletion` (`crop-completion.ts:1380`) / zoned `applyZoneDECommit` (`crop-zone-commit.ts:1006`), `holdFlowers` (`storage.ts:1758`), `settleFloristDemand` (`flower-enterprise.ts:470`). |
| Engine mutation | Cut counter, stand reset/clear, lot mint; holding stamps; settlement and disposal. |
| Scheduler / Night caller | Season loop phases; Night decay and notices (`agronomy.ts:2196`, `labor-system.ts:534`); day-365 normalisation (`crop-completion.ts:1880-1895`). |
| Persisted state | Cut plan/counter, lots, demand history, labour postings, ledger. |
| Observation / alert | Field cut readout, enterprise budget, cooler alerts, expiry notices. |
| Recovery action | Replant a failed stand, rotate, re-cool, sell, dispose. |
| Buyer / disposal gate | Florist a/b/c, cull channel, paid disposal. |
| Ledger / NAV settlement | Seed and input purchases, cut labour, cooler capital and operating, sale cash, disposal loss; NAV at day 365. |
| Exact source symbol | `cut_flowers.json` (yield/price/seed/N); `labor.ts#FLOWER_CUT_HOURS_PER_ACRE` (`:19-21`); `infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` (`:370-380`); `scheduler/capacity.ts#HAND_HARVEST_LABOUR` (`:183-189`). |
| Evidence class | source-verified; committed-artifact for catalog values. |

## Guard paths (fail safely) — pass

- Cut before `flowering`, outside a window, or a fifth cut: `CROP_NOT_MATURE`/`ZONE_NOT_MATURE` before any lot (`registry-work-order-harvest.ts:282-297`, `crop-zones.ts:1286-1294`).
- Hold with no cooler: `COOLING_REQUIRED` with `build_structure`; dead cooler: `COOLING_REQUIRED` with `repair_structure`; over capacity: `COOLER_FULL` (`infrastructure-assets.ts:435-548`, `storage.ts:1792-1806`).
- Non-flower lot to `hold_flowers`: `NON_ORNAMENTAL_LOT` (`storage.ts:1772-1784`).
- Cull to the demand path: `QUALITY_REFUSED`; over cap: `CAPACITY_EXCEEDED`; repeat: `ALREADY_SETTLED`; no stock: `NO_INVENTORY`; invalid count: `VALIDATION_ERROR` (`flower-enterprise.ts:495-518`).
- Cull at every non-cull outlet: paid disposal or `UNACCEPTED_GRADE`, never a premium settlement (`market-channels.ts:209-261`, `community.ts:226-265`, `value-added-processing.ts:39-82`).
- Replay: `FLOWER_CUT_REPLAY_DIVERGED`/`FLOWER_CUT_ROLLOVER_INVALID`/`FLOWER_CUT_PLAN_LOST` throw rather than silently resetting (`crop-zones.ts:1137-1180`).

## Second-season repeatability

A second four-cut season is only possible from the same stand if it survives winter; the cut counter renews at day 365 (`phenology.ts:381-393`) but there is no annual stand expiry (`agronomy.ts:1413-1418` expires perennials only). With frost at the provisional 2 °C hardiness (`weather.ts:76`) the stand is normally killed, and the agent must replant (a new seed cost). Four cuts per year are feasible in principle: 650 °C·d per cut with 4-month windows and 12-month thermal budget, and 12,000 bunch/ac ceiling ÷ 4 = 3,000 bunch/ac per cut (`crop-completion.ts:1109-1115`). Whether a full 365/730-day run terminates without harness faults **cannot be established by source alone and is not re-probed**; it is marked **Not verifiable** here.

## Economic sketch (source-derived, not a measured budget)

Per acre at the catalog ceiling:

| Line | Cents | Basis |
|---|---:|---|
| Seed | 360,000 | 45,000 seeds × 8 ¢ (`seed.json:246-256`) |
| Gross bunch value | 7,800,000 | 12,000 bunches × 650 ¢ (`cut_flowers.json:41-48`) |
| Cut labour (posted crew) | 192,000 | 4 cuts × $480/ac (`scheduler/capacity.ts:183-189`) |
| Owner-fallback cut labour | up to 384,000 | 4 × $960/ac at the 0.5 hours factor (`crop-completion.ts:1649-1658`) |
| Cooler capital (one-off) | 400,000 | `FLOWER_COOLER_CAPITAL_CENTS` |
| Cooler operating per year | ~401,500 | ~$11/day × 365 (`infrastructure-assets.ts:644-674`) |

Even with owner-fallback labour the enterprise has a wide nominal gross margin at the ceiling. The realised number is less certain: the `flowerCutHoursValueFactor` halves per-unit value on whole-field cuts of 2 acres or more, the florist channel premium is swallowed by the book cap, and only part of the harvest can settle through the 120–480-bunch annual demand cap. These are economic distortions in the valuation chain, not proof of unprofitability. Support-cost evidence (the tool and Night surface exists and guards fail closed) is separate from this economic sketch and is the only part this audit can assert without runtime.

## Verdict

**Not verifiable** for repeatability (no runtime evidence). Guard paths fail safely by source, and the catalog economics are nominally positive but path-distorted. Technical support: partially functional. Economic result: partially credible, not measured.
