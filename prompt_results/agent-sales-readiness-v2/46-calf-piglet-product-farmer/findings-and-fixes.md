# Findings and fixes - calf / piglet product

**Verdict: READY-WITH-GAPS.** The piglet product settles end-to-end; the beef-calf young-stock mechanics are not ready. Every finding below cites a file/symbol pair and its live-caller chain. No tests or full-season probes were run in this re-run (operator compute policy), so no finding rests on an unexecuted runtime claim.

## F1 [High] Cattle wean path is dead while processing derives age from weight

- **Where:** `src/farmbench/tools/livestock/registry-livestock-followups.ts#weanFollowup` (`:1532`, `daysSinceBirth ?? 0`); `src/farmbench/tools/registry/animal-care.ts#process_livestock` (`:1232-1242`, weight-derived age fallback); `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (`:1949-1983`, `:2236`); `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (`:1035-1039`, `:1787-1789`).
- **Why:** a cattle herd bought in a run never receives `daysSinceBirth`, and the Night tick only increments an existing value. `manage_livestock action:wean` therefore reports `WEAN_NOT_READY` ("below weaning age") on the normal purchase + automatic-calving path, while `process_livestock` can pass the same decision by estimating age from weight. Only the manual `assist_birth`/`parturition` action resets the stamp to 0 (and then 180 days must still pass), so the weaned premium (and its NAV bucket) is effectively unreachable for cattle in a real run.
- **Live caller chain:** `manage_livestock` -> `manageLivestockFollowups` -> `weanFollowup` -> `weanEligibility`; versus `process_livestock` -> `weanEligibility(ageFromWeightDays(...))`.
- **Why it was missed:** the covering unit test injects `daysSinceBirth: 200` directly (`tests/unit/entity-readiness/animals-beef-cow-calf.test.ts:106-119`) instead of buying the herd.
- **Fix:** one shared `ageDaysForHerd(herd)` helper (`daysSinceBirth ?? ageFromWeightDays(species, avgWeightKg)`) used by both gates; initialize `daysSinceBirth` at purchase from the catalog/curve; add an assertion that a purchased herd's wean and process verdicts agree.

## F2 [Medium] Wean gate is herd-level, and calving paths stamp age differently

- **Where:** `weanFollowup` (`:1528-1535`); `removeHeadAndValue` (`src/farmbench/engine/livestock-value.ts:225-260`); automatic calving in `src/farmbench/engine/livestock-tick.ts` (`:1740-1790`); manual `assist_birth`/`parturition` in `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (`:877-883`, `:1538-1544`).
- **Why:** eligibility ages and weighs the *herd*, not the newborn. A swine herd bought at 180 days can tag newborn head as weaned on birth day. Automatic Night calving leaves `daysSinceBirth` untouched (parturition rows are forecast-only, `src/farmbench/engine/livestock.ts:744-756`), while the manual assist tools reset it to 0 - so the same herd's wean eligibility depends on how it calved.
- **Fix:** derive weaned head from individual/cohort records and newborn age; reset the age stamp consistently on every calving path.

## F3 [Medium] Reverse species map excludes dairy from beef-calf

- **Where:** `speciesForLivestockProduct` / `speciesIdsForLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:143-185`); consumed by `livestockProductGateBlock` (`:394-464`) via `welfareHerds` (`:702-705`).
- **Why:** `dairy_cow.products` includes `beef-calf` (`src/farmbench/catalog/data/animals/animals.json`), but the beef-calf reverse map returns only `beef_cow_calf`. A dairy source herd's standstill/quarantine/clinical-sick gate and welfare multiplier are skipped; `cull-cow` and `graded-carcass` already special-case dairy. The residue probe still follows lot lineage (`src/farmbench/engine/food-safety.ts:188-213`), so this is a gate gap, not a total blind spot.
- **Fix:** return `['dairy_cow','beef_cow_calf']` for `beef-calf` and add a cross-species mapping test.

## F4 [Medium] Weaned premium is a NAV-only asset with no ledger leg

- **Where:** `weanedHeadPremiumCents` (`src/farmbench/engine/livestock-growth.ts:356-364`); NAV (`src/farmbench/engine/scoring.ts:801`, `:845`, `:956`); `weanedPremiumCentsFromLot` (`src/farmbench/engine/livestock-value.ts:286-317`); sale book value (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1298-1336`); `livestockSaleBookValueEntries` (`src/farmbench/engine/livestock-value.ts:369-445`).
- **Why:** the premium enters NAV but is never posted to the ledger when it moves from herd to lot. At sale it is added to `bookValueCents`, so the posting credits `inventory` by lot value + premium even though only lot value was ever debited. The inventory account drifts below the sum of lot book values; no invariant reconciles them (`src/farmbench/engine/state/invariants-foundation.ts:137-160` only bounds the premium).
- **Fix:** debit `inventory` when the premium is created (or exclude it from the sale's inventory credit and book the realized premium as a gain); add an inventory-ledger-vs-lots reconciliation.

## F5 [Medium] Young-stock prices are flat per head and ignore weight/age

- **Where:** `livestockProductLotAmounts` (`src/farmbench/engine/animal-enterprises.ts:157-195`); `livestockProductBaseQuoteCents` (`registry-livestock-sales.ts:223-227`).
- **Why:** a `head`-unit product prices as `basePrice x headCount`. A 550 kg finished beef animal and a newborn both mint a 150,000 c `beef-calf` lot; a 140 kg market hog and a 7 kg weaner both mint a 5,000 c `piglet` lot (a pork lot for the same hog is about 23,000 c). The agent gets no signal that it is selling the wrong cohort, and weight improvements earn nothing.
- **Fix:** weight- or age-banded young-stock prices (engine-derived, not caller prices), or restrict the young-stock products to a bounded weight/age band with a refusal outside it.

## F6 [Medium] `sell_product` disappears when no livestock domain remains

- **Where:** `LIVESTOCK_ONLY_TOOLS` and `availableToolsForState` (`src/farmbench/tools/registry.ts:1041-1083`); `hasDomain` (`src/farmbench/engine/active-domains.ts:6-15`, livestock only when `state.livestock.length > 0`).
- **Why:** the special case exposes `sell_product` without livestock only for `processed_*` inventory or value-added lines/batches. Raw `piglet`/`beef-calf` lots are not `processed_*`, so a farm that has sold or lost every herd cannot sell the young-stock lots it already owns.
- **Fix:** expose `sell_product` when any inventory lot belongs to a mapped livestock product or the non-animal set, not only for finished goods.

## F7 [Low] Observation lacks per-herd weaned head, product id and readiness

- **Where:** `HerdObservation` (`src/farmbench/engine/observe.ts:1402-1418`); `HerdDetailView` (`:1631-1663`); premium total (`:657`, `:716`); `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:641`).
- **Why:** the agent sees a farm-wide premium but cannot tell which herd is weaned, how many head, what product it becomes, or whether the gate is open.
- **Fix:** publish `weanedHead`, `weanedCalfProductId`, `sowHead` and the `weanEligibility` verdict per herd, plus a `WEAN_READY` alert naming `manage_livestock action:wean`.

## F8 [Low] `saleableLots` quotes livestock products against the crop market

- **Where:** `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts:1248-1385`); `market.pricesCents` is populated from the crop catalog only (`src/farmbench/engine/scenario.ts:643-660`, `:781`).
- **Why:** a piglet or beef-calf lot has no market price entry, so `basePriceCentsPerUnit` is 0 and `netQuoteCentsPerUnit` collapses to the `max(1, ...)` floor - a 1-cent quote beside a 0-cent spot quote - and `enablingTool` says `sell_spot` (`:1363`) even though the real outlet is `sell_product`.
- **Fix:** resolve mapped livestock products through their catalog price and name `sell_product` (with `sell_spot` only for crops).

## F9 [Low] Advisory calf quote prices a grade the live sale ignores

- **Where:** `calfPreSaleQuote` (`src/farmbench/engine/livestock-processing.ts:1063-1103`, `gradeMultiplier` at `:1098`), surfaced by `src/farmbench/tools/registry/foundation.ts:713` and `src/farmbench/tools/registry/quotes.ts:507`; live sale `cullQuoteForHerd` (`src/farmbench/tools/livestock/registry-livestock.ts:2587-2622`) uses the cull-class curve and no grade multiplier.
- **Why:** the displayed calf quote and the settled live sale are different formulas, so an agent that plans from the quote is mispriced.
- **Fix:** have the quote call the same settlement helper, or label it explicitly as advisory with the settlement basis.

## F10 [Low] Tool descriptions omit `wean` and `piglet`

- **Where:** `manage_livestock` description (`src/farmbench/tools/livestock/livestock.ts:92-105`); `process_livestock` description (`src/farmbench/tools/registry/animal-care.ts:1163`).
- **Why:** `wean` is a live action (`FOLLOWUP_ACTION_HANDLERS`, followups `:1625-1626`) but is absent from the action list, and `piglet` is absent from the processing product list even though it is valid for swine. A text-only agent cannot discover either.
- **Fix:** advertise `wean` in the action list and every mappable product in the processing description.

## F11 [Low] `weanedSaleProductId` sow guard never fires for a sow-role herd

- **Where:** `weanedSaleProductId` (`src/farmbench/engine/livestock-growth.ts:269-280`) calls `resolveLivestockRoleBaseline(speciesId)`, which resolves `swine` to `swine_finish` (`src/farmbench/engine/calibrated-livestock.ts:202-208`, `:151-164`). The role-aware helper `livestockRoleForHerd` (`:224-245`) is not used.
- **Why:** the comment promises "a breeding sow is culled, never weaned", but a herd with `sowHead > 0` still maps to `piglet`. `weanedHeadPremiumCents` has the same species-only guard (`livestock-growth.ts:356-364`).
- **Fix:** pass herd facts (or the resolved role) into both helpers.

## F12 [Low] Declared arguments without a young-stock effect

- **Where:** `sellLivestockProduct` (`registry-livestock-sales.ts:1338-1388`, `:606-611`).
- **Why:** on a weaned lot `head`/`headCount` are ignored and only echoed in `ignoredArgs`; for `piglet`/`beef-calf`, `channel` is silently dropped (honoured only for honey). The ignored-argument policy in [[tool-domains#Ignored argument policy]] expects every declared key to be honoured, echoed or rejected.
- **Fix:** echo `channel` in `ignoredArgs` when unused and reject `head` on weaned lots with an explicit reason.

## Verified working

- **source-verified** Both `beef-calf` and `piglet` are catalog livestock rows with positive head prices (`src/farmbench/catalog/data/products/livestock.json:114-145`).
- **source-verified** `speciesForLivestockProduct` resolves `piglet` -> `swine` and `beef-calf` -> `beef_cow_calf`; an unknown id returns `null` and the sale refuses it with `INVALID_SALE`, never rerouting to beef-calf (`registry-livestock-sales.ts:143-170`, `:537-546`).
- **source-verified** A caller price returns `INVALID_SALE` before state changes (`registry-livestock-sales.ts:518-530`), and the provider schema filters the same keys (`src/farmbench/tools/input-schema-fallbacks.ts:752-793`).
- **source-verified** A successful sale posts a balanced cash or receivables entry, consumes the matching lots and premium proportionally, and records processor standing (`registry-livestock-sales.ts:1298-1518`; `src/farmbench/engine/livestock-value.ts:369-445`).
- **source-verified** Processor pickup receivables settle into cash at Night (`src/farmbench/engine/market-system.ts:1124-1160`).
- **source-verified** Lot grade is stamped at processing from persisted state and priced at sale through the canonical grade table (`animal-care.ts:1360-1400`; `market-sale-paths.ts:397-405`).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none).
