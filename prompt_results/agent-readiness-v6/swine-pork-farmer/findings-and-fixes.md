# Findings and fixes - swine / pork farmer audit

**Fixed evidence setup:** seed `42` · ruleset `realism_v1` · opening `standard` · horizon `365` days
**Evidence classes:** source-verified · committed-artifact · runtime-probed (none) · historical.
No source was modified. Each finding names the exact owner and a positive/negative regression
scenario.

**Counts:** Critical 2 · High 2 · Medium 6 · Low 2.

---

## SW-01 - Farrowing can overfill housing and deadlock the Night phase

- **Severity:** Critical (harness crash / loop blocker).
- **Evidence class:** source-verified.
- **File / symbol:** `src/farmbench/engine/livestock-tick.ts:1829-1833` (Night birth head),
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1540-1553` (manual
  parturition), `src/farmbench/engine/housing.ts:787-795` (`assertHousingInvariants`
  occupancy check), `src/farmbench/engine/tick.ts:109-118` (invariant run per tick),
  `src/farmbench/engine/facade.ts:329-335` (Night always validates),
  `src/farmbench/tools/tool-codes.ts:1017-1031` (`TypeError` → `HARNESS_ERROR`),
  `src/farmbench/tools/registry/housing.ts:1102-1113` (`move_herd` is `M/A/E` only).
- **Why:** A herd bound to a housing at `capacityHead` farrows. Both birth paths add the
  litter to `herd.head` with no headroom check. On the next Night tick `assertHousingInvariants`
  throws `housing <id> over capacity`. `runTick` does not catch it, the dispatcher classifies a
  raw `TypeError` as `HARNESS_ERROR`, and the thrown state is never committed - so the agent
  retries the same Night forever. `move_herd`/`create_housing` are `M/A/E`, so they cannot be
  called at Night to repair the pen.
- **Exact fix:** introduce one shared helper, e.g. `housingHeadroomForHerd(state, herd)` in
  `src/farmbench/engine/housing.ts`, and use it in both birth paths before adding head. If the
  litter does not fit, add only the fitting head and persist the remainder as
  `pendingNewbornHead` with a `HOUSING_FULL` notice naming `create_housing`/`move_herd` for the
  next `M/A` phase (or auto-place the litter into a nursery housing). Do not relax the
  invariant.
- **Positive regression:** a 95/100 housed sow herd farrows a 10-pig litter → the Night tick
  completes, head is 100 with 5 pending newborns, and a notice names `move_herd`; the next
  morning the agent moves the herd to a 200-head barn and the 5 newborns are placed.
- **Negative regression:** an unhoused herd farrows normally and gains the full litter; a
  housed herd at exactly capacity does not exceed `capacityHead` after any tick.

---

## SW-02 - Newborn head inherits the adult herd average weight (money mint)

- **Severity:** Critical (money mint / state corruption).
- **Evidence class:** source-verified, with source-derived arithmetic.
- **File / symbol:** `src/farmbench/engine/livestock-tick.ts:1829-1833` (birth adds head only),
  `src/farmbench/engine/livestock-detail-tick.ts:637-662` (cohort weights not written back to
  `herd.avgWeightKg`), `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1540-1553`
  (manual parturition), `src/farmbench/tools/registry/animal-care.ts:1332-1359`
  (`process_livestock` prices at `herd.avgWeightKg`), `src/farmbench/engine/animal-enterprises.ts:160-195`
  (`livestockProductLotAmounts`), `src/farmbench/tools/livestock/registry-livestock.ts:2531-2580`
  (live sale prices at the herd average).
- **Why:** A farrowing sow herd at `avgWeightKg = 140` gains 10 piglets but keeps the 140 kg
  average. The very next `process_livestock` call mints `10 × 140 kg ≈ 3,086 lb` of pork at
  75 c/lb ≈ `231,450` c of inventory and P&L, or sells the same 10 head live for ~`231,000` c.
  The sow herd cost `30,000` c. The detail table does create individual newborns at birth
  weight, but its roll-up never rewrites the herd aggregate that settlement reads.
- **Exact fix:** add one helper (e.g. `herdAfterBirth(herd, litter, speciesId)` in
  `src/farmbench/engine/livestock-nutrition.ts`) that recomputes
  `avgWeightKg = (oldHead × oldAvg + litter × SPECIES_GROWTH_CURVES[speciesId].birthWeightKg) / (oldHead + litter)`
  (and leaves `valueCents` to the existing book-value settlement), and call it from both the
  Night birth branch and `parturitionLivestock`.
- **Positive regression:** a 1-head, 140 kg sow herd farrows 10 → `avgWeightKg ≈ 14.1 kg`;
  processing the 10 piglets mints ≈ `2,475` c, not `231,450` c.
- **Negative regression:** a tick with no birth leaves `avgWeightKg` bit-identical; a herd
  whose average was already newborn-weighted is not double-discounted.

---

## SW-03 - Raw-meat `collect product=pork unit=kg` can never succeed

- **Severity:** High (advertised capability dead; misleading rejection).
- **Evidence class:** source-verified.
- **File / symbol:** `src/farmbench/tools/livestock/registry-livestock.ts:455-482`
  (`resolveProductUnitDraw` `explicitOnly`), `:1234-1251` (`isRawMeatCollect`), `:1532-1543`
  (`INSUFFICIENT_INVENTORY`), writers `src/farmbench/engine/species-husbandry.ts:411-414`
  (eggs) and `src/farmbench/engine/livestock-husbandry.ts:2041-2061` (wool), description
  `src/farmbench/tools/registry/value-added-processing.ts:108-117`.
- **Why:** For `unit: 'kg'` the handler takes the `explicitOnly` branch, which reads
  `herd.productUnitsByProductId[productId]`. No code anywhere writes a `pork` (or any meat)
  bucket, so the draw is always zero and the call always returns `INSUFFICIENT_INVENTORY` -
  with no `enablingTool`. The value-added tool description nevertheless tells agents to
  produce the raw lot this way instead of with `process_livestock`.
- **Exact fix:** in `resolveProductUnitDraw`, either derive the raw-meat draw from persisted
  live weight (head × `avgWeightKg` × published dressing) and write the bucket when the herd is
  processed, or delete the raw-meat collect branch and return
  `{ code: 'VALIDATION_ERROR', data: { enablingTool: 'process_livestock' } }` (the same
  redirect style already used for crop lots).
- **Positive regression:** `collect product=pork unit=kg` on a 140 kg hog either mints a
  processing-ready kg lot or returns a redirect naming `process_livestock`; the value-added
  line can consume the resulting lot.
- **Negative regression:** `collect product=pork unit=kg` on a herd with no persisted weight
  still refuses without minting anything, and eggs/wool/milk collect behavior is unchanged.

---

## SW-04 - Stage-scoped swine roles have no live caller

- **Severity:** High (advertised capability dead; materially misleading documentation).
- **Evidence class:** source-verified.
- **File / symbol:** `src/farmbench/engine/calibrated-livestock.ts:224-267`
  (`livestockRoleForHerd`, `resolveLivestockRoleForHerd`, `housingCapForLivestockRole`),
  `src/farmbench/engine/livestock-growth.ts:269-284, 352-366`,
  `src/farmbench/engine/state/herd-state.ts:328` (comment claiming callers).
- **Why:** A repository-wide search finds no call site of the role derivation outside its own module.
  Herds never carry `swine_nursery`/`swine_sow`; `resolveLivestockRoleBaseline('swine')` always
  resolves `swine_finish`. The nursery/sow FCR (1.8/6), weights and cull products are
  unreachable, and the documented "callers consult the role for housing caps and sale gates"
  is false.
- **Exact fix:** either wire the role into the readers that need it - `buy_livestock` cap,
  the FCR selection in `src/farmbench/engine/livestock-tick.ts:1525-1529`, the cull product in
  the sale outlets - using `resolveLivestockRoleForHerd({ speciesId, sowHead, avgWeightKg,
  daysSinceBirth })`, or remove the role tree and the claims in `livestock-growth.ts` /
  `herd-state.ts`.
- **Positive regression:** a herd with `sowHead > 0` resolves `swine_sow` (FCR 6, pork cull),
  and a 10 kg herd resolves `swine_nursery` (FCR 1.8, piglet cull).
- **Negative regression:** a 140 kg herd with no sows still resolves `swine_finish` (FCR 3).

---

## SW-05 - Every swine purchase is stamped as a sow herd; litter is per herd, not per sow

- **Severity:** Medium (partial mechanic / hidden state).
- **Evidence class:** source-verified.
- **File / symbol:** `src/farmbench/tools/livestock/registry-livestock-sales.ts:1942-1946`
  (`sowHeadForPurchase`), `src/farmbench/engine/livestock-growth.ts:434-439`
  (`REPRODUCTION_CURVES.sow.litterSize = 10`), `src/farmbench/engine/livestock-breeding.ts:309-337`
  (litter applied once per herd).
- **Why:** `buy_livestock` stamps `sowHead = min(8, head)` on *every* swine purchase, even a
  finisher purchase, and a 1-head purchase yields the same 10-piglet litter as an 8-sow herd.
  The "0-8 sows" catalog band is therefore not a real population model.
- **Exact fix:** stamp `sowHead` only on an explicit breeding purchase (a catalog purpose or a
  separate `swine_sow` purchase), and derive the expected litter from the sow count, e.g.
  `litterSize × sowHead` with a cap, in `advanceHerdGestation`.
- **Positive regression:** buying 10 finisher pigs leaves `sowHead` absent and no farrowing
  occurs; buying 1 bred sow stamps 1 and farrows one 10-pig litter.
- **Negative regression:** `sowHead` never exceeds 8 and a non-breeding herd cannot be
  force-bred by a caller `sows` argument (still ignored).

---

## SW-06 - `enableDisposalCompounding` run flag has no live reader

- **Severity:** Medium (hidden/unconditional charge; documented gate missing).
- **Evidence class:** source-verified.
- **File / symbol:** `src/farmbench/engine/livestock-husbandry.ts:48` (declaration),
  `:1658-1750` (`advanceDisposalCompounding` never reads it),
  `src/farmbench/engine/finance-system.ts:176` (unconditional Night caller),
  `src/farmbench/engine/finance/lifecycle-night.ts:41-47`,
  `src/farmbench/engine/state/invariants-extra.ts:2738-2742` (validates a flag nobody reads).
- **Why:** `lat.md/livestock-systems.md:79` says compounding is gated by the run flag and that
  "off uses the flat dispose path", but the charge runs for every run. A farm with no deadstock
  is unaffected; a farm with a death is charged even when the flag is false.
- **Exact fix:** in `advanceDisposalCompounding`, return `state` unless
  `state.extendedSystems?.enableDisposalCompounding === true` (or resolve it from
  `runConfig`); alternatively delete the flag, its invariant and the doc claim if always-on is
  intended.
- **Positive regression:** flag absent/false + an overdue carcass → no compounding charge and
  the preview still reports the would-be charge.
- **Negative regression:** flag true + an overdue carcass → exactly one charge per night,
  replay-idempotent.

---

## SW-07 - Housing-guide economics are published but not consumed

- **Severity:** Medium (advertised economics dead).
- **Evidence class:** source-verified.
- **File / symbol:** `src/farmbench/engine/housing.ts:138-157, 188-285`
  (`housingCostCentsPerHeadDay`, `feedMultiplier`, `nightHealthBonus`,
  `predationTakeSharePerNight`), `src/farmbench/tools/registry/housing.ts:258-407`
  (`create_housing` posts no ledger entry).
- **Why:** Only `welfareHousingPoints`, the facility defaults and `eggPremiumMultiplier` are
  read elsewhere. Confinement housing is created for free and costs nothing per head-day, and
  the advertised feed/predation/health modifiers never reach the tick. A swine farmer's housing
  choice therefore has no operating cost.
- **Exact fix:** charge `housingCostCentsPerHeadDay × head` for bound herds in the Night
  finance composer, and apply `feedMultiplier`/`nightHealthBonus`/`predationTakeSharePerNight`
  in the livestock tick (or remove them from the published guide).
- **Positive regression:** a 100-head confinement herd posts 200 c/night of housing cost and
  the guide's number reconciles to cash.
- **Negative regression:** a herd with no bound housing posts no housing charge.

---

## SW-08 - Four-component swine ration is debited in equal kilogram shares

- **Severity:** Medium (economically misleading; no biological basis).
- **Evidence class:** source-verified.
- **File / symbol:** `src/farmbench/tools/livestock/registry-livestock.ts:843-891`
  (`share = Math.floor(quantityKg / components.length)`).
- **Why:** A complete swine ration debits 25% of every kilogram from `mineral-mix` at
  200 c/kg. For 100 head at 2.5 kg/head/day that is 62.5 kg/day of mineral ($125/day) versus a
  plausible 2-5% inclusion. No component-share table exists in `livestock-ration.ts`.
- **Exact fix:** publish per-species component shares next to `SPECIES_RATIONS` (e.g.
  `RATION_COMPONENT_SHARES.swine = { 'cattle-grain': 0.55, 'soy-meal': 0.25,
  'fodder-roots': 0.15, 'mineral-mix': 0.05 }`) and debit each lot by its share, keeping the
  remainder on the primary lot.
- **Positive regression:** feeding 100 kg of a complete swine card debits 55/25/15/5 kg and
  the mineral bill is 5% of the ration.
- **Negative regression:** a declared component with no backed lot still returns
  `INSUFFICIENT_INVENTORY` before any inventory changes.

---

## SW-09 - Manual `parturition` bypasses the farrowing-interval stamp and gestation-loss roll

- **Severity:** Medium (gate bypass; compounds SW-02).
- **Evidence class:** source-verified.
- **File / symbol:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1468-1584`
  versus `src/farmbench/engine/livestock-tick.ts:1829-1833` and
  `src/farmbench/engine/livestock-breeding.ts:290-337`; interval guard
  `registry-livestock-husbandry.ts:295-322`.
- **Why:** The Night path rolls `gestationLossProbability` and stamps
  `lastFarrowingYearIndex/Day` for swine. The manual action is deterministic
  (`daysBred >= gestationDays` always calves) and leaves `lastFarrowing*` unset, so the
  160-day farrowing-interval guard on the next `breed` does not fire.
- **Exact fix:** have `parturitionLivestock` call the same `advanceHerdGestation` settlement
  (loss roll, `lastFarrowing*` stamp) instead of its own `advanceGestation` call.
- **Positive regression:** a manual term parturition can lose the litter at the published
  probability and stamps `lastFarrowing`; an immediate re-breed is refused `REBREEDING_TOO_SOON`.
- **Negative regression:** a herd less than 114 days bred still returns `NOT_DUE` from both paths.

---

## SW-12 - Purchased swine arrives past its own market age and weight

- **Severity:** Medium (core grow-out stage unexercisable for purchased stock).
- **Evidence class:** source-verified, with source-derived arithmetic.
- **File / symbol:** `src/farmbench/catalog/data/animals/animals.json:112`
  (`purchase_age_days: 180`), `src/farmbench/engine/livestock-growth.ts:74-85, 178-203`,
  `src/farmbench/engine/livestock.ts:81-84` (cap = 140 kg).
- **Why:** The swine curve reaches market weight at 120 days; at 180 days it is ~146 kg, which
  the 140 kg cap truncates. A bought herd is therefore at the cap after its first tick, so the
  feed-conversion stage only ever runs for farm-born animals - whose weight basis is SW-02.
- **Exact fix:** align the catalog purchase contract with the curve (e.g. `purchase_age_days`
  in the nursery/finisher entry range, or publish a purchase weight and start the herd from it
  with matching `daysSinceBirth`), keeping one cap authority.
- **Positive regression:** a bought hog starts near nursery/finisher entry weight and gains
  toward 140 kg over a plausible grow-out.
- **Negative regression:** buying at 180 days still clamps at 140 kg and never exceeds the cap.

---

## SW-10 - `MANAGE_LIVESTOCK_ACTIONS` does not list dispatchable actions

- **Severity:** Low (schema/document drift).
- **Evidence class:** source-verified.
- **File / symbol:** `src/farmbench/tools/livestock/registry-livestock.ts:3597-3629` versus
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1602-1607`.
- **Why:** `castrate`, `tag_id`, `hoof_trim`, `dental` and `dehorn` dispatch through the
  husbandry table but are absent from the published action list and from the tool description.
  The list has no consumer in `src/` (only a unit test), so it documents rather than validates.
- **Exact fix:** derive the published list from the union of the handler tables (or add the
  missing actions), and add a test asserting every handler key is advertised.
- **Positive regression:** the description and list include `castrate` for swine and the call
  still requires skill 0.5 plus the stockperson specialty.
- **Negative regression:** an action with no handler still returns `VALIDATION_ERROR`.

---

## F13-01 - `feedForGainKg` has no live caller (carried open)

- **Severity:** Low (dead published helper).
- **Evidence class:** source-verified.
- **File / symbol:** `src/farmbench/engine/calibrated-livestock.ts:281-288`; unused import
  `src/farmbench/engine/livestock.ts:6`.
- **Why:** The only reference outside its definition is the unused import; Night growth uses
  `feedConversionGainKg` instead. Prior reports listed this as open Low and it is unchanged.
- **Exact fix:** remove the unused import (or wire the helper into `finalizeHerdTick` if it is
  meant to be the FCR authority).
- **Positive regression:** no behavior change, no unused-import lint.
- **Negative regression:** the helper stays exported for API consumers and its unit tests still
  pass.
