# Stage 3 — Minerals

## Intended behavior

`lat.md/livestock-systems#Nutrition and growth` assigns `mineralBalancingDose` and the mineral state to `src/farmbench/engine/livestock-nutrition.ts`; `lat.md/nutrient-herd-detail#Body condition and hazards` adds condition/hazard drift. The intended loop is: identify a deficiency, dose a balanced mineral, and see the deficiency actually corrected with a settled cost.

## What works now

- Exposed and reachable. `manage_livestock` routes `minerals`/`mineral`/`mineral_supplement`/`supplement_minerals` to `mineralsFollowup` and `set_mineral_deficiencies`/`set_deficiencies`/`record_deficiencies` to `deficienciesFollowup` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:471-651,654-710,1038-1044`).
- Inventory is real and priced. `order_input { product: 'mineral-mix', quantity: 100 }` produced a catalog-priced lot (~9 cents/kg) delivered on the next morning tick; `supplement_minerals` consumes the exact kg and value from that lot and rejects missing/wrong-product/over-quantity lots with `INSUFFICIENT_INVENTORY`/`VALIDATION_ERROR` (`:480-525`).
- Correction is real. Probe: `set_mineral_deficiencies(['selenium low','zinc low'])` then a 50 kg supplement cleared both flags, set `lastSupplementedDay: 2`, left `inventoryKg: 50`, and raised health by +0.5 (`supplementMinerals`, `src/farmbench/engine/livestock-nutrition.ts:166-195`).
- Night balancing works. After injecting a fresh `iodine low` flag with the reserve covering ≥2× daily need, one Night tick cleared it via `applyMineralTick` → `mineralBalancingDose` (`src/farmbench/engine/livestock-nutrition.ts:100-132,225-242`). `mineralBalanceReport` publishes `daysOfCover` (`:257-278`) to both `get_herd_status` and `get_herd_welfare_status` (`src/farmbench/tools/registry/animal-care.ts:512-516`).

## What is broken or missing now

- **Deficiencies are caller-invented (CN-05, High).** `deficienciesFollowup` accepts an arbitrary `deficiencyFlags` array of non-empty strings and writes it verbatim via `setMineralDeficiencies` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:663-688`). Nothing in the engine derives a flag from ration, soil, feed hazard, BCS, or clinical state. A text-only agent cannot "identify" a real deficiency — it can only guess a label, and the system accepts the guess as truth.
- **No deficiency alert in observation (CN-05, High).** `buildObservation` never reads `herd.minerals.deficiencyFlags`; `mineralBalanceReport` is reachable only through explicit `get_herd_status`/welfare calls. A herd can run deficient with no prompt-visible signal.
- **No production payoff from balancing (Medium).** The only direct effect of `supplementMinerals` is `+0.5 healthPct` and flag removal; there is no link from a corrected selenium/zinc flag to survival, growth, fertility, or milk. Combined with CN-01, mineral discipline cannot change weaned head.
- **Per-phase need is split implicitly (Low).** `applyMineralTick` divides daily need by 4 (`src/farmbench/engine/livestock-nutrition.ts:105`) while `mineralStatus#dailyNeedKg` does not (`:161`), so the status/readout and the consumption math use different denominators. Not exploitable, but confusing for an agent planning cover days.

## Exact fixes

1. Add an `assess_mineral_status` read tool (or extend `deficienciesFollowup` with `action: 'assess'`) that derives flags from the herd's ration evaluation (`src/farmbench/engine/livestock-ration.ts#evaluateRation`), feed hazard (`feedHazardHealthFactor`), BCS trend, and species baselines, returning evidence for each flag. Mark caller strings as `observed` vs engine-`derived`.
2. Add a mineral alert in `src/farmbench/engine/observe.ts#buildObservation` for herds with `deficiencyFlags.length > 0` or `daysOfCover < 3`, with `requires: 'supplement_minerals'` and the product id that clears it.
3. Thread corrected-flag state into the neonate survival factor introduced for CN-01 so balancing a deficiency measurably improves survival.
4. Align `dailyNeedKg` denominator between `mineralStatus` and `applyMineralTick` (document whether the ledger is per-phase or per-day) so `daysOfCover` is honest.
