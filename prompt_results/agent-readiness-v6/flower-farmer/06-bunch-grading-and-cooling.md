# Stage 6 — Bunch grading and cooling

**Audit config (all rows below):** seed `1` (recorded, **not executed**), ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks. Runtime behavior **not re-probed**.

**Stage verdict: Partially functional.** The grading line, stem→bunch conversion, dated shelf life, cooler capacity/energy and one-time spoilage are all wired on current source. The gaps are economic/schema: the 15% grading premium is stamped into inventory and `other_income` but not reliably realized in cash (FF-07), and the provider-facing schemas for the grading tools omit the `lotId`/`lineId` arguments their handlers read (part of FF-06 pattern).

## Evidence matrix

| Claim | Public tool / action | Registration & availability | Handler / engine mutation | Scheduler / Night caller | Persisted state & invariant | Source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Grading line buildable | `build_postharvest_line` (`kind: flower_grading`) | `cropAnimalExpansionToolEntries` order in registry, phase `M/A/E` | `buildPostharvestLine` posts capital, appends line + NAV-bearing structure; refuses duplicate via `ALREADY_INSTALLED` | — | `extendedSystems.postharvest.lines`, `structures` | `engine/postharvest.ts#buildPostharvestLine` (367), `#POSTHARVEST_LINES` (91); `tools/registry/crop-animal-expansion.ts:76` | source-verified |
| Graded lot minting + grade preservation | `process_harvest_lot` (`lotId`, `lineId`) | same entries, phase `M/A/E` | `processHarvestLot` mints `<lot>-GRADED[-line-year-day-suffix]`, preserves persisted flower grade and quality snapshot; rejects re-processing (`ALREADY_GRADED`) | — | inventory `GradedLotState` with `gradedAtYearIndex/Day`, `sourceLotId` | `engine/postharvest.ts#processHarvestLot` (500-735), graded lot 643-661 | source-verified |
| Stem→bunch / net weight conversion | (intake math) | — | `lotQuantityKg('bunch', productId, qty)` converts via `flowerBunchesToPounds` → kg; `kgToLotUnit` returns whole bunches; `trimLossPct: 0` for flower_grading | — | `lot.quantity` integer bunch | `engine/postharvest.ts:553-614`; `engine/flower-contract.ts#flowerBunchesToPounds` (87), `#FLOWER_NET_WEIGHT_LB_PER_BUNCH` (57) | source-verified |
| Grade table & haircuts | `get_flower_enterprise_budget` grade ladder | phase `*` read | `gradeLadder` from `FLOWER_GRADES` × `GRADE_DISCOUNTS` (0/8/22/65); `worstGrade` resolves stacks; unknown → `DEFAULT_GRADE_DISCOUNT` | — | lot grade | `engine/flower-enterprise.ts:948-951`; `engine/flower-contract.ts#FLOWER_GRADES` (33); `engine/grade-discounts.ts#GRADE_DISCOUNTS`, `#worstGrade` | source-verified |
| Dated shelf life + one-time spoilage | `get_postharvest_status`, Night | status tool phase `*` | `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7`; `advancePostharvestNight` haircuts only unspoiled graded lots once | Night: `createLaborSystem` calls `advancePostharvestNight` | `gradedSpoiled`, `gradedAt*`, `gradedShelfLifeDays` | `engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (199), `#advancePostharvestNight` (739); `engine/labor-system.ts:535`; `engine/state/invariants-extra.ts:2377-2399` | source-verified |
| Cooler capacity / energy gate | `manage_storage action=hold_flowers` (alias `hold_produce`), `hold_flowers` | `storageToolEntries` (`hold_produce` registered at 3126) | `holdFlowers` writes cooler setpoints + owning structure; `flowerCoolingGate` refuses with `COOLING_REQUIRED` and `flowerCoolerCapacityGate` refuses with `COOLER_FULL`; caller temperature/humidity/grade/price ignored | — | lot `holdingTempC/RhPct`, structure occupancy | `engine/infrastructure-assets.ts#flowerCoolingGate` (435), `#flowerCoolerCapacityGate` (506), `#flowerLotHoldingFailed` (554); `tools/registry/storage.ts:1792-1803,2391,3126` | source-verified |
| Graded-lot sale gate | `sell_direct` | phase `M/A/E` | `gradedLotSaleGate` refuses `EXPIRED_PRODUCT`/`WITHDRAWAL_ACTIVE` using persisted stamps only | — | graded lot fields | `engine/value-added-processing.ts#gradedLotSaleGate` (481), `#gradedLotExpired` (446); `tools/registry/market-channels.ts:851-859` | source-verified |

## Complete trace

- **Exposed:** `build_postharvest_line`, `process_harvest_lot` and `get_postharvest_status` are single entries in `cropAnimalExpansionToolEntries` (lines 76/106/137). `hold_flowers` is an action on registered `manage_storage`/`hold_produce`; its hint alias resolves (`enabling-tool-aliases.ts`).
- **Reachable:** `build_postharvest_line` needs cash for 350,000c capital; `process_harvest_lot` needs an installed `flower_grading` line and a flower `bunch` lot; `hold_flowers` needs a serviceable cooler (and its capacity). All are discoverable via `get_postharvest_status`, `get_storage_status` and `get_flower_enterprise_budget`. The `flower_grading` line rejects non-ornamental lots (`NON_ORNAMENTAL_LOT`), keeping grain out.
- **Executed:** `processHarvestLot` checks line condition, lot quantity, prior processing, crop-share reservation, unit conversion, per-day kg capacity (300 kg/day for flower_grading), cash for labour+energy, trim loss, then mints a graded lot and posts labour/utilities plus a premium into `inventory`/`other_income` (`postharvest.ts:676-699`). `advancePostharvestNight` runs in the Night system (`labor-system.ts:535`).
- **Effective:** the graded lot keeps the persisted florist grade and quality snapshot; vase-life decay from `advanceFlowerQuality` (flower-quality.ts:153) continues in holding; `flowerLotHoldingFailed` forces a failed-holding lot to `cull` at sale (`flower-enterprise.ts:523-527`).
- **Observable/recoverable:** `get_postharvest_status` publishes lines and processed kg; observation publishes `flowerLots[]` with grade/vase life/holding conditions and enabling tools; `get_flower_enterprise_budget` carries packing/cooler cost provenance.
- **Settled/durable:** one-time spoilage is stamped (`gradedSpoiled`) and ledger-written; invariants validate graded shelf-life stamps and unique ids (`invariants-extra.ts#assertHistoryAndGradedLots` 2318).
- **Repeatable:** a lot can be partially consumed and re-run on a later day with a distinct graded id; a second pass over an already-worked lot is rejected.

## Findings touching this stage

- **FF-07 (High)** — the 15% `flower_grading` `valuePremiumPct` is posted to `inventory`/`other_income` but, like the 18% channel premium, is capped at the market quote at sale; see `findings-and-fixes.md`.
- **FF-06 (High)** — `process_harvest_lot`'s provider-facing schema exposes only `action`, `lineId`, `lotId` per the generated table; the handler reads `lotId`/`lineId` so this specific pair is expressible, but the broader sale/budget crop args are not. No separate grading-line finding is raised.

## Fix pointer

See **FF-07** and **FF-06** in `findings-and-fixes.md`.
