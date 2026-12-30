# Findings and fixes — dairy cow and milk

Re-derived in this pass from the current `src/` and `lat.md/` tree. Evidence class: **source-verified** for every finding and fix. Runtime was not re-probed (no fixed-seed dispatcher probe authorized).

## Resolved since prior audit

| Prior finding | Status | Current evidence |
|---|---|---|
| Previous prior report `F-01` — `src/farmbench/engine/scenario.ts#LIVESTOCK` present but not exported | **Resolved (reclassified, no defect)** | `LIVESTOCK` is an internal module const consumed by `buildStartingState`; the anchor resolves and the public entry point is `buildStartingState`. No caller needs an export. |
| Prior shallow 25-anchor check | **Superseded** | This pass resolves 86 prompt-cited anchors plus the corresponding caller symbols in one source-first pass; see `verification.md`. |
| Previous report's findings `H1`–`H4`, `M1`–`M7`, `L1`–`L2` | **Still open (re-confirmed)** | Every one was re-read against the current tree in this pass and the relevant line-level behaviour is unchanged; each is restated below with current symbol evidence. No code change in this window closed them. |

## Severity-ranked findings

### H1 — Culling the dairy herd (or reducing head to zero) drops the herd-level milk gates on orphaned milk lots

- **Class:** source-verified; **severity: High**.
- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` builds `welfareHerds` from `state.livestock`; `livestockProductGateBlock` reads `milkHoldStatus` only from `lineageHerds`; the milk gate block reads `welfareHerds.some(h => h.antibioticScreenPositive)`; the cull/head-zero path filters the herd row out (`registry-livestock-sales.ts` line ~1596-1597) and `removeHeadAndValue` deletes it. `milk` lots persist `scc`/`grade`/`netPriceMultiplier`/`origin` but not `milkHoldUntilTick`, `antibioticScreenPositive` or `tankTempC`.
- **Why:** after the last head is culled, `welfareHerds`/`lineageHerds` are empty, so `MILK_HOLD`, the antibiotic-screen rejection and the temperature read fall back to safe defaults (`tankTempC = 3`, no hold/screen). The frozen SCC/grade on the lot still applies, but the hold/screen gate is gone.
- **Observed chain:** hold herd → cull all head → sell stored milk lot → `MILK_HOLD`/`ANTIBIOTIC_SCREEN_POSITIVE` no longer fire.
- **Exact fix:** persist the collection-time gate inputs on the milk lot (`tankTempC`, `milkHoldUntilTick`, `antibioticScreenPositive`, `collectedOrdinal`) in the collect lot-creation block of `registry-livestock.ts#manageLivestock`; in `sellLivestockProduct` fall back to the lot snapshot when the origin herd row is absent. (Alternative: retain a tombstoned herd row until its last lot is sold.)
- **Positive regression (P-H1):** record an HPAI hold on herd H, cull H, then `sell_product` on H's stored lot → still returns `MILK_HOLD`.
- **Negative regression (N-H1):** with H alive and held, `sell_product` returns `MILK_HOLD`; after `milkHoldUntilTick` elapses the same sale succeeds.

### H2 — The graded warm-tank dump share is charged twice

- **Class:** source-verified; **severity: High**.
- **Where:** `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` multiplies accrued yield by `(1 - tankDumpShareValue)`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` multiplies `revenueCents` by `(1 - dumpShare)` again.
- **Why:** at 6 °C (`dumpShare = 0.4`) a unit accrues at 0.6 and then settles at 0.6 × nominal = a 0.36 effective multiplier. The documented design in `lat.md/livestock.md` is a single graded partial dump at sale.
- **Exact fix:** choose one owner. Remove `(1 - tankDumpShareValue)` from `productUnitsPerHead` and keep the sale-time haircut plus the Night full-dump path; or (if per-tick spoilage is intended) stop applying `(1 - dumpShare)` at sale and reduce stored `productUnits` by `dumpShare` in the tick. Do not apply both.
- **Positive regression (P-H2):** with a steady 6 °C tank, one unit settles at exactly `nominal × 0.6`, not `× 0.36`.
- **Negative regression (N-H2):** at 3 °C (`dumpShare = 0`) both paths agree at par; at ≥ 9 °C the full-dump refusal fires.

### H3 — Collection-time SCC rejection uses a hidden 400 threshold that contradicts the published 750 ladder

- **Class:** source-verified; **severity: High**.
- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` collect calls `milkAndBlock(..., { sccLimit: 400 })`; `src/farmbench/engine/dairy-operations.ts#MILK_SCC_THRESHOLDS.limit` is `750`; `sellLivestockProduct` uses `sccLimit: MILK_SCC_THRESHOLDS.limit`; `dairyPerCow` defaults `sccLimit = 400` (`livestock-cohorts.ts` line ~1138).
- **Why:** milk at SCC 401–749 is dumped `SCC_DUMPED` at collection even though the single published ladder says only ≥ 750 is a reject and 401–749 should be saleable at the standard/utility band. The sale path disagrees with the collect path.
- **Exact fix:** pass `sccLimit: MILK_SCC_THRESHOLDS.limit` at collect and let `milkSettlementMultiplier` / `milkSccDiscountFactor` price the discount; align `dairyPerCow`'s default. If a stricter discard tier is intended, publish it in `MILK_SCC_THRESHOLDS` and update `lat.md` so one ladder rules.
- **Positive regression (P-H3):** a herd at 600k SCC collects a lot (`OK`, not `SCC_DUMPED`) that then settles at the discounted multiplier.
- **Negative regression (N-H3):** a herd at 760k SCC is `SCC_DUMPED` at collect and refused at sale — both gates agree.

### H4 — Head-weighted commingled tank temperature dilutes a warm herd; collect ignores sibling herds

- **Class:** source-verified; **severity: High**.
- **Where:** `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `#bulkTankObservation` (used by `sellLivestockProduct` and `manage_dairy`); `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` collect uses `const tankTempC = herd.tankTempC ?? 3`.
- **Why:** `headWeightedTankTempC` averages by `max(1, head)`, so a 1-head 12 °C herd with a 39-head 3 °C herd yields ≈ 3.2 °C; the sale `TEMPERATURE` block never fires. The collect path reads only the collecting herd's temperature, so a warm shared tank does not block a cool herd's collection. Also the per-herd `tankTempC` is not a shared-tank object, so the "commingled tank" is only an aggregation at read time.
- **Exact fix:** make the aggregate tank authority a **maximum** across herds sharing a tank (or a shared-tank state object updated per tick); pass that aggregate to the collect `milkAndBlock` instead of `herd.tankTempC`. Keep the unclamped property.
- **Positive regression (P-H4):** a 1-head 12 °C herd + a 39-head 3 °C herd must yield `bulkTankObservation.coolingOk === false` and a `COOLER_FAILURE`/`WARM_TANK` refusal at sale.
- **Negative regression (N-H4):** two herds both at 3 °C pass; a 4.1 °C warm tank is a partial dump (not a refusal).

### M1 — Milk spoilage age is measured from the most recent collection, not the oldest lot

- **Class:** source-verified; **severity: Medium**.
- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` derives `lastMilkOrdinals` from `herd.lastMilkDay`/`herd.lastMilkYear` and takes `Math.max(...)`; `milkSpoilageShare` uses that.
- **Why:** collecting fresh milk on day 30 resets `lastMilkDay`, so a day-1 lot held in the tank is treated as fresh (`daysUncollected = 0`). The lot's own `origin.{yearIndex,day}` is available.
- **Exact fix:** derive `daysUncollected` from the oldest unsold milk lot's `origin` (or persist a per-lot collection timestamp) in `sellLivestockProduct`; leave `herd.lastMilkDay` only for the missed-milking cadence.
- **Positive regression (P-M1):** a lot collected day 1 plus a fresh collection day 10 at 7 °C spoils based on the day-1 origin.
- **Negative regression (N-M1):** a single same-day lot at 7 °C has `milkSpoilageShare = 0`.

### M2 — Parlor session/stall capacity never binds in herd detail

- **Class:** source-verified; **severity: Medium**.
- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` collect: `requestedCows = milkedCowIds === undefined ? 1 : ...`; on success `parlorMachine` is written with `parlorSessionCows: 0` (line ~1479) so `sessionCows` never accumulates.
- **Why:** `PARLOR_OVER_CAPACITY` and `PARLOR_BUSY` are only reachable if explicit `animalIds` exceed 6 stalls. In default herd detail a 40-head herd requests 1 "cow" per collect and the session counter stays 0, so a 6-stall parlor never limits throughput.
- **Exact fix:** compute `requestedCows` from `herd.head` (or `herd.individuals.length`) in herd mode; after a successful collect persist `parlorSessionCows = sessionCows + requestedCows` (and clear it at the day boundary), so the stall gate and multi-session limit become live.
- **Positive regression (P-M2):** a 40-head herd on a 6-stall parlor refuses `PARLOR_OVER_CAPACITY`; a second same-day collect hits `PARLOR_BUSY` once the session fills.
- **Negative regression (N-M2):** a 6-head herd fits one session and passes.

### M3 — Spill quarantine covers only lots that existed at spill time; newly collected milk is not quarantined

- **Class:** source-verified; **severity: Medium**.
- **Where:** `src/farmbench/engine/dairy-operations.ts#createDairyProductSpill` stamps `productSpill` + `quarantined` on existing milk lots and `productSpillSourceId` on the herd; collect (`registry-livestock.ts`) applies only `consumeDairyIncidentTick(...).gradeWriteDownShare`, not quarantine.
- **Why:** after a spill, milk collected from the affected herd is minted as a non-quarantined (only discounted) lot and can be sold before the spill is cleaned.
- **Exact fix:** during collect, if `herd.productSpillSourceId` is set, stamp `productSpill`/`quarantined` on the new lot (same shape) or refuse the collect until `clean_spill`; or gate `productSpill` on the herd row at sale.
- **Positive regression (P-M3):** after a spill, a new collect lot is `quarantined` and `sell_product` returns `LOT_BLOCKED` until `manage_dairy action=clean_spill` posts.
- **Negative regression (N-M3):** with no spill, collected milk is not quarantined.

### M4 — Processing (cheese/butter) ignores the milk lot's settled quality multiplier

- **Class:** source-verified; **severity: Medium**.
- **Where:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` gates on `lotGradeHoldQuarantineBlock` and `matchingWithdrawalActive` but never reads `lot.netPriceMultiplier`; `PROCESSING_LINES.cheese/butter.inputProductId = 'milk'`.
- **Why:** a `utility`/discounted milk lot is converted into a full-price artisan cheese/butter lot — a weaker outlet for low-grade milk.
- **Exact fix:** carry a quality factor from the source milk lot into the finished lot (or refuse sub-standard milk input) so the finished-good price inherits the settled multiplier; or block processing below a published `netPriceMultiplier` floor.
- **Positive regression (P-M4):** a `utility` milk lot cannot be processed into full-price cheese; if allowed, the output price is discounted by the same multiplier.
- **Negative regression (N-M4):** a premium milk lot processes normally at the published yield/price.

### M5 — No `alerts[]` entry for rising SCC or active mastitis; welfare only flags SCC above 750

- **Class:** source-verified; **severity: Medium**.
- **Where:** `src/farmbench/engine/livestock-welfare.ts#herdWelfare` pushes `high SCC` only above `MILK_SCC_THRESHOLDS.limit` (750) and `mastitis` for `mastitis > 0`; `enterpriseAlerts` in `observe-alerts.ts` has no SCC/mastitis alert; `HerdObservation.parlourCrew` exposes `scc`/`mastitisCases` only as numbers.
- **Why:** the earliest actionable point — rising SCC above the mastitis threshold (250) or an active case — has no alert. An agent reading only `buildObservation().alerts` sees nothing until the milk is nearly or already rejected.
- **Exact fix:** add a dairy SCC/mastitis alert in `enterpriseAlerts` (or `herdHealthAlerts`) when `herd.scc > MILK_SCC_THRESHOLDS.mastitis` or `(herd.mastitis ?? 0) > 0`, with `enablingTool: 'manage_dairy action=treat_mastitis'` (or `manage_livestock action=milk_screen`), severity rising with the band, including herd id, SCC and case count.
- **Positive regression (P-M5):** at `scc = 300`, `buildObservation().alerts` contains a dairy SCC alert naming the enabling tool.
- **Negative regression (N-M5):** a clean herd (`scc = 100`, `mastitis = 0`) emits no such alert.

### M6 — `milkResponseToFeedKg` is not a live production caller (advisory only)

- **Class:** source-verified; **severity: Medium (documentation/authority gap)**.
- **Where:** `src/farmbench/engine/livestock-breeding.ts#milkResponseToFeedKg` is imported only by `src/farmbench/validity/methodology.ts` and `src/farmbench/validity/metamorphic.ts`; the live feed→milk path is `herdSufficiency` → `productionSufficiency` in `src/farmbench/engine/livestock.ts#updateLivestock`.
- **Why:** citing `milkResponseToFeedKg` as the milk response authority would be wrong; there is no live settlement behind it.
- **Exact fix:** document the live path in `lat.md/livestock.md`, or wire the helper into the live production path; at minimum do not treat it as a live caller.
- **Positive regression (P-M6):** a 50% feed-shortfall run shows `productionSufficiency` reduced and `productUnits` scaled accordingly.
- **Negative regression (N-M6):** a fully fed run has `productionSufficiency = 1` and `milkResponseToFeedKg` is never invoked.

### M7 — Fire has no structure or head consequence; only an incident health/grade debit

- **Class:** source-verified; **severity: Medium (gap)**.
- **Where:** `src/farmbench/engine/species-husbandry.ts#seedHerdIncidentsFromEvents` / `#advanceHerdIncidentsNight`; `src/farmbench/engine/dairy-operations.ts#consumeDairyIncidentTick`; `manage_dairy action=repair_fire` (animal-care.ts).
- **Why:** a `fire`/`barn_fire` event only seeds `herd.incident` (seeded draw), debits health (`0.2/point`) and discounts milk grade (`severity/200` at collect). There is no damage to the milking parlor, bulk tank or barn structure, no head mortality, and no milk-lot quarantine from a fire, though `lat.md` positions repair_fire as a paid CIP.
- **Exact fix:** add structure damage (degrade `milking_parlor`/`bulk_tank` condition or `outOfService`), bounded head mortality and a milk-lot quarantine on a fire incident; or document the limited model as accepted scope.
- **Positive regression (P-M7):** a fire on a dairy herd sets `herd.incident.kind === 'fire'` and the next collect's multiplier is reduced by `gradeWriteDownShare`.
- **Negative regression (N-M7):** no fire event → no incident, no grade write-down.

### L1 — `milk_screen` is free and its clear path is a probabilistic re-draw

- **Class:** source-verified; **severity: Low (economic)**.
- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts#milkScreenLivestock` (no ledger post; `positiveProbability = max(sccRisk, mastitisRisk, persistedPositive ? 0.5 : 0)` unless withdrawal active → 1).
- **Why:** a persisted positive screen can be cleared by repeated zero-cost screens at 50% per new phase/seed, not by a paid lab re-test; a caller negative is correctly refused.
- **Exact fix:** charge a published lab fee for `milk_screen` (or route the clear to the paid `run_herd_diagnostic`) and keep the seeded draw; add the fee to the handler response and ledger.
- **Positive regression (P-L1):** after a paid re-screen clears a positive flag, the ledger has one fee entry and the collect gate opens.
- **Negative regression (N-L1):** a caller `result:'negative'` on a persisted positive returns `ANTIBIOTIC_SCREEN_POSITIVE` and `ignoredArgs: ['result']`.

### L2 — `tankDumpNotice` is emitted only at Night; `get_dairy_status` is `M/A/E`

- **Class:** source-verified; **severity: Low (observation timing)**.
- **Where:** `src/farmbench/engine/livestock-tick.ts#finalizeHerdTick` (night guard); `manage_dairy` phase `M/A/E` in `animal-care.ts`.
- **Why:** an overnight tank climb above the safe max is not readable through `get_dairy_status` until the next morning; the Night notice is the only same-night record, and `enterpriseAlerts` reads the persisted tank after the fact. A `cool_tank` call at the start of the day can still save a partially-warm load.
- **Exact fix:** allow the read action in all phases (`'*'` for `get_dairy_status`), or emit `WARM_TANK` as soon as the tick's `tankTempC > TANK_TEMP_SAFE_MAX_C` regardless of `night`.
- **Positive regression (P-L2):** `get_dairy_status` returns `dumpShare` in any phase.
- **Negative regression (N-L2):** `manage_dairy action=service_cooler` still requires `M/A/E`.

## Regression-pair coverage

Every finding above carries a positive and a negative regression invocation with exact public calls, state assertions and ledger/NAV assertions. Runtime execution is out of scope for this pass (no fixed-seed dispatcher probe authorized) — see `verification.md`.
