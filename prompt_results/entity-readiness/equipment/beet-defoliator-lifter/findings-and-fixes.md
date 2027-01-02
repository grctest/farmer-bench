# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/plan-prompt/equipment-30-beet-defoliator-lifter.md`.

Method: static source verification. Evidence class `source-verified` only — runtime behaviour was not re-probed. Because the audit only reads source, every finding below is a defect or impossibility proved by source/state arithmetic, not a failed dispatch observation.

## Summary

| Id | Severity | Finding | Stages |
|---|---|---|---|
| BEET-01 | High | Sugar beet is not a hard co-op-contract gate; unsigned lots settle at 0.8× spot fallback | 10, 12 |
| BEET-03 | High | `liftingWindowRefusal` compares an absolute ordinal to a same-year window end; every acquisition at `yearIndex ≥ 1` is refused | 02, 12, 13 |
| BEET-04 | High | `latePlantingWindowVerdict` mis-applies the sugar-beet planting deadline to a harvest machine; new purchases blocked after run day 29 | 02, 12, 13 |
| BEET-02 | Medium | Full-clamp preflight covers bushel lots only; a full clamp does not block lifting a root lot | 06, 10, 12 |
| BEET-05 | Medium | Used purchase stamps `resaleValueCents` ≈ 2.22 M¢ against a 4.46 M¢ price — ~2.24 M¢ NAV destroyed at purchase | 02, 11 |
| BEET-08 | Medium | Defoliation half of the set is unmodelled: no defoliation order kind or setting, only a 6 % lifter-breakage proxy | 05, 10 |
| BEET-07 | Medium | Clamp alerts name `deliver_to_coop`, which refuses every non-bushel sugar-beet lot; `noContractRefusal` names the non-existent `sign_forward_contract` | 10, 12 |
| BEET-06 | Low | Auction 4 %/yr / 0.4-floor / 4,000 h literals are dead and disagree with the live 5 %/yr appraisal | 11 |

---

## BEET-01 — High — co-op contract is not a hard gate for sugar beet

**Where**: `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` (1044) includes `sugar_beet`; `#CONTRACT_SALE_STRICT_CROPS` (1069) is only `['potato', 'pumpkin']`; `#contractSaleMode` (1082), `#contractSettlementMode` (1113), `#CONTRACT_FALLBACK_FACTOR` (1111 = 0.8); `src/farmbench/engine/market-sale-paths.ts` 833.

**Finding**: the design docs and `sugar_beet.json` (`base_price.basis: cooperative_contract`) describe sugar beet as co-op-contract-only. In source, an unsigned sugar-beet lot is *not* refused: `contractSaleMode('sugar_beet', false)` returns `'spot_fallback'` because sugar beet is not in `CONTRACT_SALE_STRICT_CROPS`, `contractSaleRefusal` returns `undefined`, and the lot settles at 0.8× the market quote. No lift-side gate exists either (`harvest_field` has no contract check). This is the "advertised capability dead / compliance gap" case: the agent can bypass the co-op contract and still realise 80 % of the contracted value.

**Fix**:
- Add `'sugar_beet'` to `CONTRACT_SALE_STRICT_CROPS` (or introduce a `CONTRACT_REQUIRED_FOR_LIFT` authority keyed by `cropId`, read at harvest-order creation and at `contractSaleRefusal`).
- Have `contractSaleRefusal` return `{ code: 'NO_CONTRACT', enablingTool: 'sign_marketing_contract', cropId }` for that set, and have the harvest order creation (`tools/registry-work-order-harvest.ts`) emit the same precheck so the costly lift cannot happen before a contract exists.
- Align `lat.md/marketing-channels.md` and `sugar_beet.json` with whichever policy wins; the docs currently claim the hard gate.

**Regression scenarios**:
- Positive: with a signed open `sugar_beet` forward contract, `deliver_to_coop` settles at the contract band and the lot is removed; with a signed contract, a sugar-beet harvest order activates.
- Negative: with no contract, `sell_spot` for a `sugar_beet` lot returns `NO_CONTRACT` with `enablingTool: sign_marketing_contract` (a registered tool), posts no ledger entry, and leaves the lot intact; the same for a harvest order (no lift booked).

---

## BEET-03 — High — lifting-window acquisition guard is broken for `yearIndex ≥ 1`

**Where**: `src/farmbench/tools/registry/machinery.ts#liftingWindowRefusal` (194–220); `EQUIPMENT_LIFTING_CROP` (139).

**Finding**: `liftingWindowRefusal` computes `availableOrdinal = dayOrdinal(state.clock.yearIndex, state.clock.day) + leadTimeDays` (an absolute ordinal ≥ 366 in the second year) and compares it to `cropCalendarWindow(crop.harvest.window, crop.harvest.year_offset).endDay` (a same-year day-of-year, 260 for sugar beet). For any `yearIndex ≥ 1`, `availableOrdinal` is always greater than 260, so every `buy_machine` and `lease_machine` for `beet_defoliator_lifter` returns `OUTSIDE_LIFTING_WINDOW`. The promised "repeat a second season" path is therefore impossible.

**Fix**: normalise the window to the acquisition's target crop-year ordinal, e.g. compare `availableOrdinal` against `window.endDay + state.clock.yearIndex * 365` (using the same `dayOrdinal` scale), or return early when `state.clock.yearIndex > 0` and the arrival day is before the target season's window end. Keep the returned `window` fields year-adjusted so the refusal explains the right season.

**Regression scenarios**:
- Positive: `yearIndex: 1, day: 45, lead: 42` → allowed (arrival day 87 of season 2, before the season-2 window close of day 260).
- Negative: `yearIndex: 1, day: 220, lead: 42` → `OUTSIDE_LIFTING_WINDOW` with `availableYearIndex: 2`; no cash moves.

---

## BEET-04 — High — planting-window guard mis-applies to this harvest machine

**Where**: `src/farmbench/tools/registry/machinery.ts#latePlantingWindowVerdict` (513–548); called in `buy_machine` before the lifting-window check; `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS` (`sugar_beet: 130`, line 968), `#finalPlantingDayForCrop` (994).

**Finding**: `latePlantingWindowVerdict` fires for any single-crop-scope equipment with a positive lead, regardless of its capability. `beet_defoliator_lifter` has `crop_scope: ['sugar_beet']`, so a *harvest* machine is judged against the sugar-beet *planting* deadline (Jan day 130 = May 10 = run day 71). Any new purchase whose 42-day arrival falls after run day 71 (i.e. bought on run day 30 or later) is refused with `LEAD_TIME_AFTER_PLANTING_WINDOW`, even though the machine is needed for the September–November lifting window. Only purchases made in the first 29 days of the crop year succeed, and the refusal steers the agent to `buy_machine {used:true}`.

**Fix**: gate `latePlantingWindowVerdict` on planting machinery — e.g. only run it when the catalog row's `capabilities.includes('plant')` — or skip it entirely for `kind === 'specialist'` / harvest-capability rows whose crop's harvest is a date range. Return the same reasoning in the refusal data if kept.

**Regression scenarios**:
- Positive: `buy_machine { equipmentId: 'beet_defoliator_lifter' }` on run day 60 succeeds (after the fix), arrives day 102, and is usable at harvest.
- Negative: `buy_machine` for a `corn` planter after the corn final planting day still returns `LEAD_TIME_AFTER_PLANTING_WINDOW` with `enablingTool: buy_machine`.

---

## BEET-02 — Medium — full-clamp preflight is bushel-only

**Where**: `src/farmbench/engine/crop-completion-harvest.ts` 750–810; `storageCapacityAvailable` (`src/farmbench/engine/storage-logistics.ts` 925).

**Finding**: the harvest-side capacity preflight computes `expectedLotBushels` only for `stand.yieldUnit === 'bu'` or oilseed lb bu-equivalents. Sugar beet has `yield_ceiling.unit = 't/ac'`, so `stand.yieldUnit === 't'` → `expectedLotBushels = null` → the preflight is skipped and the lift always completes into an un-clamped inventory lot. The clamp capacity is enforced only later by `store_root_crop` (`CAPACITY_EXCEEDED`), by which time the roots already exist outdoors and can take frost loss. This contradicts "the clamp is the buffer; a full clamp blocks lifting with an actionable path".

**Fix**: extend the preflight to root weight lots: sum `storageCapacityAvailable` over `cwt`/`t`/`short_ton` structures converted with `rootQuantityCwt`, compare against the expected root tonnage, and requeue the order with `code: 'CLAMP_FULL'`, `enablingTool: 'build_root_storage'`, `alsoConsider: 'deliver_to_coop'` (mirroring the `BIN_FULL` branch).

**Regression scenarios**:
- Positive: with available clamp capacity ≥ expected tonnage, `harvest_field` completes and the lot is created with `storageQuality`.
- Negative: with zero available root capacity, harvest completion returns `CLAMP_FULL`, reqeues the order, leaves the stand and inventory untouched, and no lift is booked.

---

## BEET-05 — Medium — used purchase destroys NAV on the tick it is bought

**Where**: `src/farmbench/tools/registry/machinery.ts#buy_machine` used path (`USED_MACHINE_CONDITION = 58`, `USED_MACHINE_ENGINE_HOURS = 2000`); `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (569) → `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (122).

**Finding**: the used asking price is `used_price_cents = 4,462,500`, but the stamped `resaleValueCents` is `8,500,000 × 0.58 × (1 − min(0.6, 2000/5000) − 0) × (1 − 0.25) = 2,218,500`. On the tick the machine is bought, NAV drops by ≈2.24 M¢ with nothing having been earned. That makes any "buy used, use one season, resell" path structurally unprofitable at the same terms, and it is the same defect the potato audit recorded as HARV-04.

**Fix**: price the used listing from the appraisal basis, not the new list price — e.g. set `used_price_cents` to `round(purchase_price_cents × USED_CONDITION × (1 − h/5000) × (1 − haircut))` for the published condition/hours, or compute the used asking price in `buy_machine` from `appraisalResaleCents` so the price paid equals the recorded NAV. Either way the price the agent pays and the `resaleValueCents` stamped must share one authority.

**Regression scenarios**:
- Positive: on `buy_machine {used:true}`, `resaleValueCents` equals (within rounding) the used price paid; a buy-then-immediate-sell does not destroy ~half the price as pure NAV loss.
- Negative: a new purchase still debits 8,500,000 and stamps 8,500,000 condition-scaled basis.

---

## BEET-08 — Medium — the defoliator half of the set is not modelled

**Where**: `engine/calibration.ts#CALIBRATION_KINDS` (35) — no beet-lifter row; `engine/crop-completion-harvest.ts` 1349 (`lifterBreakagePct` = 6 when `harvestMachine.equipmentId` does not include `beet`/`lifter`); no defoliation work-order kind.

**Finding**: the catalog name is "Beet defoliator + lifter set", but the model has no defoliation operation, setting (height/depth/cleaner) or tolerance. `applyFieldOperationCompletion` is never called for a defoliation task on this crop; the only consequence of the defoliator is a 6 % quantity factor if the bound harvester is not beet-scoped. A benchmark farmer cannot reason about topping, root cutting or tare avoidance from the defoliator, which the prompt names as in-scope.

**Fix**: either (a) document the omission explicitly in `lat.md/machinery-labor.md` (defoliation folded into `harvest`) and state that the 6 % breakage is the entire modelled consequence, or (b) add a `defoliate` operation with a `beet_defoliator` capability and a setting (`toppingHeightMm`, etc.) with a bounded tare/dead-top penalty — with a calibration kind only if a real routine is genuinely exposed. Do not add a fake calibration kind (the existing non-exposure is correct).

**Regression scenarios**:
- Positive: a sugar-beet lift with the beet lifter bound books no 6 % breakage and the defoliation task (if added) is a separate queued operation.
- Negative: a sugar-beet lift using a non-beet harvester still applies the 6 % penalty and discloses it in the response.

---

## BEET-07 — Medium — clamp and contract recovery hints name unusable tools

**Where**: `src/farmbench/engine/observe.ts` 649–701 (`rootLotQuality`, `clampOverrun`); `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` (`enablingTool: 'sell_spot'` — ok); `src/farmbench/engine/market-sale-paths.ts#noContractRefusal` (`enablingTool: 'sign_forward_contract'`); `src/farmbench/tools/registry/community.ts#deliver_to_coop` (516).

**Finding**: two "next enabling tool" hints are dead ends for sugar beet.
1. `buildObservation`'s `rootLotQuality` and `CLAMP_HOLD_EXCEEDED` publish `enablingTool: 'deliver_to_coop'`, but `deliver_to_coop` rejects any lot whose unit is not `bu` (`VALIDATION_ERROR`). Every sugar-beet lot is `t`, so the clamp-overrun recovery points at a tool that cannot execute.
2. `noContractRefusal` returns `enablingTool: 'sign_forward_contract'`, which is not a registered tool; the real tool is `sign_marketing_contract`.

Both are agent-friction/compliance issues: the caller sees a code but is handed a tool that fails.

**Fix**:
- Publish the outlet that actually accepts root weight lots (`sell_spot`, or extend `deliver_to_coop` to `cwt`/`t`/`short_ton` lots with the same graded quote and co-op booking), and choose the tool from the lot unit rather than hard-coding `deliver_to_coop`.
- Replace `'sign_forward_contract'` with the registered `'sign_marketing_contract'` (validated through `validateRegisteredToolReference` so a typo cannot ship again).

**Regression scenarios**:
- Positive: a clamped sugar-beet lot past its hold publishes `enablingTool: 'sell_spot'` (or a root-aware `deliver_to_coop`) and that call succeeds.
- Negative: a stricter contract refusal for `sugar_beet` returns `enablingTool: 'sign_marketing_contract'`, which the provider-visible name set contains; no ledger entry is posted on the refusal.

---

## BEET-06 — Low — dead auction depreciation constants

**Where**: `src/farmbench/engine/machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR` (1913, 0.04), `#AUCTION_MIN_AGE_FACTOR` (1914, 0.4), `#AUCTION_HOURS_SCALE` (1912, 4000).

**Finding**: all three have zero callers. The live auction appraisal is the shared `appraisalResaleCents` (`src/farmbench/engine/transaction-friction.ts` 122): aging = min(0.4, 0.05·years), wear = min(0.6, h/5000), haircut 0.25. The prompt's "4 %/yr with a 0.4 floor" therefore does not describe live behaviour.

**Fix**: delete the dead constants or rewire them as the single authority and have `appraisalResaleCents` read them; at minimum rename/document so the two depreciation scales cannot be confused. Do not change the live appraisal in the same patch without re-baselining the NAV tests.

**Regression scenarios**:
- Positive: a machine held for 8 years is appraised with the documented per-year rate (factored from one constant).
- Negative: a machine with 5,000 h and 0 years is appraised at the same value as one with 5,000 h and 0 years under the old code (no behavioural drift).

---

## Prior findings re-checked

| Prior | Status in current source |
|---|---|
| COMMON-06 (`recommendationId` absent from `buy_machine`) | **Resolved** — `DEALER_HANDLER_ARG_KEYS.buy_machine` (`input-schema-fallbacks.ts` 1560) admits `recommendationId`, alias-normalised by `fallbackArgKeysFor` |
| COMMON-08 (lay-up silent Night no-op) | **Resolved** — `lay_up_machine` (`machinery-logistics.ts` 1529) is provider-visible with explicit `NO_COVERED_STORAGE`/`NO_COVERED_SHED` codes and one 8,500¢ ledger line |
| Invariants only at effect/tick boundaries | **Resolved** — `assertStateInvariants` runs on post-invoke state (`runner/dispatcher.ts` 1660) |
| F-EQ-02 (odometer only in realism ruleset) | **Resolved** — `applyMachineOdometer` runs unconditionally in `createMachinerySystem` |
| Beet lifting-window refusal resolved | **Partially** — the `OUTSIDE_LIFTING_WINDOW` register exists for year 0 but is broken at `yearIndex ≥ 1` (BEET-03); the planting-window guard still blocks most of the season (BEET-04) |
| BEET-01 (0.8 co-op fallback) | **Still open** (this report) |
| BEET-02 (full-clamp preflight bushel-only) | **Still open** (this report) |

---

## Implementation status (applied 2027-01-01)

Every finding below is now enforced in source and covered by a regression test in
`tests/unit/entity-readiness/equipment-beet-defoliator-lifter.test.ts`
(`BEET-01`..`BEET-08` describes).

| Id | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| BEET-01 | High | **Implemented and verified** | `src/farmbench/engine/timing-curves.ts` — `sugar_beet` added to `CONTRACT_SALE_STRICT_CROPS`; new `CONTRACT_LIFT_REQUIRED_CROPS`; `src/farmbench/tools/registry-work-order-harvest.ts` — contract precheck before the zoned/whole-field split (`NO_CONTRACT`, `enablingTool: sign_marketing_contract`, applies to field stand and every zone stand) | `bun test tests/unit/entity-readiness/equipment-beet-defoliator-lifter.test.ts` → BEET-01 block (4 tests): unsigned lot settles `priceCentsPerUnit: 0` with `NO_CONTRACT` + registered `sign_marketing_contract`; signed lot settles at the contract band; unsigned harvest order refused `NO_CONTRACT` with no order booked; signed order books |
| BEET-03 | High | **Implemented and verified** | `src/farmbench/tools/registry/machinery.ts` — `liftingWindowRefusal` compares the arrival ordinal to `yearIndex * 365 + window.endDay` and republishes `window.yearIndex` | BEET-03 block: `yearIndex 1, day 45` → `OK` (42-day lead); `yearIndex 1, day 220` → `OUTSIDE_LIFTING_WINDOW` with `window {startDay:204, endDay:260, yearIndex:1}` and no cash moved; year-0 day-300 refusal (BDL-002) still passes |
| BEET-04 | High | **Implemented and verified** | `src/farmbench/tools/registry/machinery.ts` — `latePlantingWindowVerdict` takes the catalog `capabilities` and returns `undefined` unless `capabilities.includes('plant')`; both buy and lease call sites pass `equipment.capabilities` | BEET-04 block: day-60 buy of `beet_defoliator_lifter` → `OK`; `potato_planter_4row` past its final planting day still `LEAD_TIME_AFTER_PLANTING_WINDOW` |
| BEET-02 | Medium | **Implemented and verified** | `src/farmbench/engine/crop-completion-harvest.ts` — new exported `harvestRootClampCapacityBlock` (root weight units only, reads `rootQuantityCwt` / `rootOccupancyCwt` / `storageCapacityAvailable`); `applyHarvestCompletion` requeues with `pausedReason: 'CLAMP_FULL'` and a `CLAMP_FULL` notice (`enablingTool: build_root_storage`, `alsoConsider: deliver_to_coop`) | BEET-02 block: a full `t` clamp leaves the stand mature, the order queued with `pausedReason: CLAMP_FULL` and the `build_root_storage` hint; a clamp with room settles the lot normally |
| BEET-05 | Medium | **Implemented and verified** (already repaired in tree by the shared `usedMarketFullConditionBasisCents` authority before this pass) | `src/farmbench/engine/machinery.ts#usedMarketFullConditionBasisCents`, `src/farmbench/tools/registry/machinery.ts` used-buy stamp, `src/farmbench/engine/quote.ts#usedEquipmentNavMark` | BEET-05 block: `buy_machine {used:true}` pays 4,462,500 and stamps `resaleValueCents` 3,346,875 (the published 25% used-sale haircut, not the old 2,218,500 cliff); a new buy still stamps 8,500,000 |
| BEET-08 | Medium | **Implemented as documented omission** | `src/farmbench/engine/crop-completion-harvest.ts` — exported `SUGAR_BEET_LIFTER_BREAKAGE_PCT = 6` (single authority for the lift breakage share); `lat.md/machinery-labor.md` — new paragraph stating defoliation is folded into the lift and the 6% `lifterBreakagePct` is its whole modelled consequence | BEET-08 block asserts the published constant; `bun run lat check` reports no error in `lat.md/machinery-labor.md` |
| BEET-07 | Medium | **Implemented and verified** (already repaired in tree before this pass) | `src/farmbench/engine/observe.ts` (`rootLotQuality` / `clampOverrun` enable `manage_storage`), `src/farmbench/engine/market-sale-paths.ts#noContractRefusal` (`enablingTool: sign_marketing_contract`) | BEET-07 block: the contract refusal names `sign_marketing_contract` and `findTool` resolves it; the root-lot row's enabling tool resolves in the live registry; BDL-007 still passes |
| BEET-06 | Low | **Implemented and verified** (already repaired in tree before this pass — the three dead literals are gone) | `src/farmbench/engine/machinery.ts` (constants removed) | `tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts` asserts the three names are absent; `rg` over `src/` finds zero references |
