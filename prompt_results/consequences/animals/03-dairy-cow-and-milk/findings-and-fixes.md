# Findings and fixes - dairy cow and milk

Prompt `03-dairy-cow-and-milk` | Evidence: all findings **source-verified** in the current tree; catalog values **committed-artifact**; no runtime probe. Prior reports are **historical**.

Severity is the audit's judgement of consequence: Critical = corrupts state or mints value, High = bypasses a safety/health gate or materially misprices the enterprise, Medium = weakens a gate or wastes money, Low = presentation/units/observation.

## Resolved since prior audit

The previous dairy report in this folder is historical. Each prior finding is re-checked against current source:

| Prior finding | Status | Current evidence |
|---|---|---|
| Warm-tank sale bypass by averaging | **Resolved** | `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC` is deliberately unclamped and `#tankDumpShare` grades the block; `#milkOutletBlock` is consumed by `registry-livestock-sales.ts#sellLivestockProduct` via `bulkTankObservation`. |
| Bulk-tank occupancy pounds-vs-litres | **Resolved** | `#bulkTankOccupancyLitres` converts pounds to litres from unsold milk lots plus herd buckets; a sale frees space. |
| DY-01 manure handling wage for dairy | **Still open** | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` posts `MANURE_HANDLING_CENTS_PER_HEAD_DAY` only for `herd.speciesId === 'swine'`; dairy manure accrues with no per-head handling wage. |
| DY-02 disposal compounding is one-shot per death movement | **Resolved for the per-night delta; half-open for the flag** | `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` now keys settlements per night (`${key}@${clockOrdinal}`), so the next Night charges the larger `daysLate` charge; `enableDisposalCompounding` is still never read by that function (only declared and invariant-checked). |
| DY-03 freestall pen-cleaning is not a care reason | **Resolved** | `src/farmbench/engine/care.ts#penCleaningDueDays` is now species-generic (derived from `daysSinceBedding` with `PEN_CLEANING_INTERVAL_DAYS = 7`), and `#careStatus` publishes `pen_cleaning_due` for any herd with stale bedding. |

## DC-01 (High) - Milk produced while a hold, withdrawal or quarantine is active is retained and sells after the gate lapses

- **Where**: `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`; accrual in
  `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` and
  `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead`; gate in
  `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- **Caller chain**: `manage_livestock action=collect` -> `manageLivestock` -> `collectLivestock`.
  For a held herd it returns `MILK_HOLD` (hold), `ANTIBIOTIC_SCREEN_POSITIVE` (screen), or
  `WITHDRAWAL_BLOCKED`/`QUARANTINE_BLOCK` (via `checkLivestockSaleAllowed`/`saleGateForHerd`)
  before `decrementProductUnits`. The later `milkAndBlock` withdrawal branch that would dump is
  unreachable because the function already returned.
- **Persisted before/after**: before a mastitis treatment, `productUnits = U`; during the
  16-tick withdrawal each Night still adds milk (`productUnitsPerHead` has no withdrawal term);
  after the withdrawal, `collect` mints a lot with `milkFatPct`, `milkProteinPct`, `scc`,
  `grade`, `netPriceMultiplier` and `origin` but **no hold/withdrawal stamp**. The treatment
  record stays in `treatments`, yet the sale-side residue probe reads only the current tick, so
  it passes.
- **Ledger/NAV effect**: no loss is recognised during the gate; the retained milk later posts
  `inventory` debit / `livestock_sales` credit at full value. Withdrawal milk is an asset in
  both NAV bases.
- **Evidence**: source-verified.
- **Fix**: in `collectLivestock`, when any milk gate blocks, consume the drawn units with
  `decrementProductUnits(herd, productId, draw.bucketBefore, stockUnits)` and post a zero-value
  disposal (or hold the units under a persisted dump stamp). If retention is intended, stamp
  every minted milk lot with `lotHoldUntilTick = max(treatment startedTick + withdrawalTicks,
  milkHoldUntilTick)` and make `milkOutletBlock` probe **every** milk lot, not just `gateLot`.
- **Positive regression**: buy a dairy herd, `manage_livestock action=treat product=mastitis-antibiotic ...`,
  advance 17 ticks, `manage_livestock action=collect product=milk`. Assert the withdrawn milk is
  destroyed or the lot carries `lotHoldUntilTick` and `sell_product product=milk` fails with the
  hold code. **Negative**: an untreated herd with a cold tank collects and sells with no hold.

## DC-02 (High) - The SCC diagnostic is independent of persisted SCC and can clear mastitis without treatment or withdrawal

- **Where**: `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` (lines 261-313);
  `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` (`allowEarly`).
- **Caller chain**: `run_herd_diagnostic kind=scc` -> `runHealthDiagnostic` -> herd patch.
  `result = uniform(seed,'health.treatment',day,phase('night','health',herdId:kind),0)` and
  `measuredScc = 80 + result*420`, so the "measurement" is a uniform 80..500 thousand cells/mL
  that never reads `herd.scc`. If `measuredScc > 250` it records mastitis and a treatment;
  otherwise it writes `scc = measuredScc` and `mastitis = 0` with **no** treatment record.
- **Persisted before/after**: `scc: 900, mastitis: 5` -> on a low draw `scc: <=250, mastitis: 0`,
  no withdrawal. On a high draw `scc: 1200, mastitis: 6`, plus a 16-tick withdrawal.
- **Ledger/NAV effect**: only the `800`-cent veterinary fee posts; future milk yield and price
  recover for free, and herd value (which does not carry SCC) is unchanged.
- **Evidence**: source-verified.
- **Fix**: derive the measurement from persisted state, e.g.
  `measuredScc = clamp(herd.scc * (0.8 + 0.4*draw), 80, 1000)`. When above threshold, record a
  case and a treatment; when below, keep `mastitis: herd.mastitis` unless a completed treatment
  actually cleared it. Never write `mastitis: 0` from a diagnostic-only draw.
- **Positive regression**: herd `scc 900, mastitis 5`, force a low draw, run the SCC test: assert
  the herd is not left clean without a treatment/withdrawal. **Negative**: herd `scc 100`: assert
  the measured value stays in a bounded band around 100 and no mastitis is invented.

## DC-03 (High) - Milk settles at `42 c/lb` while the calibrated Class III base is `17.5-19.5 $/cwt` (about `19 c/lb`)

- **Where**: `src/farmbench/catalog/data/products/livestock.json` (`milk`, `base_price.amount_cents: 42`, `unit: "lb"`, note "$19/cwt anchor ~42c/lb"); `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DAIRY.classIiiBaseCentsPerCwt` (`1750-1950`); `dairy-operations.ts#milkSettlementMultiplier`, `#milkCollectValueCents`, `#milkSettlementValueCents`, `#dumpedMilkLossCents`; `registry-livestock-sales.ts#sellLivestockProduct`.
- **Caller chain**: `collect` values the lot at `42 * lb`; `sell_product` re-bases on the same `42` and applies the component/SCC multiplier calibrated against `$18.50/cwt`; the Night dump converts Class III cents/cwt to cents/kg and multiplies pounds.
- **Persisted before/after**: a catalog constant, not state. A 23,450 lb lactation is worth `$9,850` at `42 c/lb` versus `$4,455` at `19 c/lb`.
- **Ledger/NAV effect**: milk inventory, `livestock_sales` and NAV are about `2.2x` the calibrated basis, and the component premium is scaled by the same factor.
- **Evidence**: committed-artifact (catalog) + source-verified (calibration).
- **Fix**: reconcile the three bases to one. Either set the milk catalog base to the calibrated per-pound value (`round(((1750+1950)/2)/100) = 19` cents, unit `lb`, note fixed), or declare `42` is cents/kg, change `unit` to `kg`, and convert at collect/sale. Then make `dumpedMilkLossCents` use the same per-pound value (see DC-11).
- **Positive regression**: sell `100 lb` of reference-grade milk: assert proceeds are the calibrated base (`~1850-1900` cents), not `4200`. **Negative**: fat/protein/SCC adjustments keep their sign and monotonicity around the reference.

## DC-04 (Medium) - Milk spoilage prices the newest herd's `lastMilkDay`, not each lot's collection age

- **Where**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (lines 1268-1288); `src/farmbench/engine/dairy-operations.ts#milkSpoilageShare`.
- **Caller chain**: `sell_product product=milk` -> `sellLivestockProduct` -> `milkSpoilageShare(tankTempC, daysUncollected*24)`.
- **Persisted before/after**: milk lots carry `origin.day/yearIndex` from collection, but the code computes `daysUncollected = today - max(herd.lastMilkDay)`. If another dairy herd was milked yesterday, a 20-day-old lot reads as one day old; if all dairy herds are gone, `lastMilkOrdinals` is empty and spoilage is zero forever.
- **Ledger/NAV effect**: overstated sale proceeds; the lot stays at book value in NAV meanwhile.
- **Evidence**: source-verified.
- **Fix**: compute age per lot from `origin` (or a stamped collection tick), evaluate `milkSpoilageShare` per lot, and quantity-weight or take the worst across the lots actually sold. Drop the herd `lastMilkDay` proxy.
- **Positive regression**: collect on day 10, advance to day 20 at `6 C`, sell: assert spoilage reflects 10 days. **Negative**: a lot collected the same day sells with zero spoilage.

## DC-05 (Medium) - Milk hold and SCC gates are per herd/lineage, not per shared bulk tank

- **Where**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#livestockProductGateBlock` (iterates `lineageHerds`); `src/farmbench/engine/dairy-operations.ts#bulkTankObservation` (reads all dairy herds).
- **Caller chain**: `sell_product product=milk` -> `livestockProductGateBlock(state, 'milk', species, lineageHerds)` -> `milkHoldStatus` per lineage herd.
- **Persisted before/after**: herd A has `milkHoldUntilTick` active; herd B has a milk lot in the same tank. Selling B's lot does not include A in `lineageHerds`, so the hold check passes even though the tank is shared.
- **Ledger/NAV effect**: B's proceeds post while A's milk is still commingled in the same physical tank.
- **Evidence**: source-verified.
- **Fix**: for `productId === 'milk'`, check `milkHoldStatus` over every dairy herd drawing the tank (the same `state.livestock.filter(speciesId === 'dairy_cow')` set `bulkTankObservation` uses), not only the lots' lineage.
- **Positive regression**: herd A HPAI-held, herd B has a milk lot: B's sale returns `MILK_HOLD`. **Negative**: no held herd: sale unchanged.

## DC-06 (Medium) - Alternate milk outlet labels settle as ordinary cash sales; the advertised disposal cost is never posted

- **Where**: `src/farmbench/engine/dairy-operations.ts#milkOutletBlock` (`payableMultiplier`, `disposalCostCents`, `MILK_OUTLET_DISPOSAL_COST_CENTS = 2500`); `registry-livestock-sales.ts#sellLivestockProduct` (reads only `allowed`/`ignoredArgs`/`code`).
- **Caller chain**: `sell_product product=milk outlet=donation` -> `milkOutletBlock` -> `milkAndBlock` -> posting. The outlet changes only `processorOutlet` for certification/welfare premiums.
- **Persisted before/after**: inventory is removed and cash is credited for a "donation" exactly as for a processor sale; a refused load leaves the lot untouched and posts no disposal.
- **Ledger/NAV effect**: donation mints cash; refusal recognises no disposal liability, though `milkOutletBlock` advertises `2500` cents.
- **Evidence**: source-verified.
- **Fix**: apply `outletGate.payableMultiplier` to `revenueCents` (so alternate outlets cannot pay the processor ceiling), and on refusal post the zero-value disposal at `MILK_OUTLET_DISPOSAL_COST_CENTS` (or `lotDisposalCostCents`) with a once key, mirroring `food-safety.ts#disposeContaminatedEggs`.
- **Positive regression**: `outlet=donation` of a clean lot settles at the outlet multiplier (not processor price) and a refused warm lot posts the `2500`-cent disposal. **Negative**: processor sale of a clean lot keeps its current proceeds.

## DC-07 (Medium) - No bulk-tank hygiene, cleaning or wear consequence

- **Where**: `src/farmbench/engine/care.ts#CARE_TASKS.tank_check` (defined, no writer); `src/farmbench/engine/dairy-operations.ts#bulkTankServiceable` (reads condition, never wears it); `registry-livestock.ts#collectLivestock` wears only the parlor; `animal-care.ts` `manage_dairy` has no tank-cleaning action (only spill/fire CIP).
- **Caller chain**: none - no public action records `tank_check` or lowers tank condition, so the "dirty bulk tank" failure class has no state.
- **Persisted before/after**: no field changes; `bulk_tank.condition` stays at its purchase value.
- **Ledger/NAV effect**: no upkeep cost and no hygiene penalty.
- **Evidence**: source-verified.
- **Fix**: record the existing `tank_check` care task on each collect/cooling and derive a bounded `daysSinceTankCheck` pressure into the mastitis/SCC path (same shape as `mastitisRiskFromBedding`), or add `manage_dairy action=clean_tank` that posts a care task and clears it. Do not invent a new buyer gate.
- **Positive regression**: skip tank checks for more than the published window and assert SCC/mastitis pressure rises. **Negative**: a checked tank keeps the baseline.

## DC-08 (Medium) - `service_cooler` and `cool_tank` charge repeatedly with no incremental effect

- **Where**: `src/farmbench/tools/registry/animal-care.ts` `manage_dairy` (`cool_tank` lines 2010-2043, `service_cooler` lines 2044-2088).
- **Caller chain**: `manage_dairy action=cool_tank|service_cooler` -> `payCost` -> herd patch.
- **Persisted before/after**: the second `service_cooler` in the same phase writes the same `cooler` values and debits another `4500` cents; the second `cool_tank` writes `3 C` again and debits `900`.
- **Ledger/NAV effect**: repeated cash expense for no benefit, reducing NAV.
- **Evidence**: source-verified.
- **Fix**: before posting, return `PRECONDITION_FAILED` when `tankTempC <= TANK_TEMP_TARGET_C` (cool) or `cooler.capacityCPerTick >= requiredCapacityCPerTick` (service), or add a phase once key.
- **Positive regression**: two `service_cooler` calls in one phase post `4500` once. **Negative**: the first call still posts and raises capacity.

## DC-09 (Medium) - The rebreeding wait reads the dam's lifetime age, and assisted birth resets that age

- **Where**: `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock` (lines 274-278, `daysSinceBirth: herd.daysSinceBirth ?? 9999`); `#assistBirthLivestock` (line 883, `daysSinceBirth: 0` on the dam); `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (derives `daysSinceCalving` from the persisted stamp).
- **Caller chain**: `manage_livestock action=breed` -> `breedLivestock` -> `rebreedingStatus`.
- **Persisted before/after**: `breedLivestock` reads the dam's lifetime `daysSinceBirth`: when it is absent (a bought dairy herd with no birth stamp) the wait check is skipped entirely (`herd.daysSinceBirth !== undefined` guard); when present it is in the hundreds after any calving, so `eligible` is true and the 60-day voluntary wait is bypassed. An assisted birth rewrites the dam to `daysSinceBirth: 0`, which also feeds growth/weight and breeding-readiness reads.
- **Ledger/NAV effect**: earlier rebreeding shortens the dry period and can raise milk income; the assisted-birth reset corrupts age-based valuation inputs.
- **Evidence**: source-verified.
- **Fix**: pass days since the persisted calving stamp (`colostrum.lastBirthYearIndex/Day` or `lastFarrowingYearIndex/Day`, falling back to `daysOpen`) into `rebreedingStatus`, exactly as the Night tick does; remove `daysSinceBirth: 0` from the dam patch.
- **Positive regression**: a cow that calved one day ago returns `REBREEDING_TOO_SOON`. **Negative**: a cow 61+ days since calving can breed.

## DC-10 (Medium) - `milk_screen` is free and rerollable each phase/day, so a persisted positive can be cleared without paying a lab fee

- **Where**: `src/farmbench/tools/livestock/registry-livestock.ts#milkScreenLivestock`.
- **Caller chain**: `manage_livestock action=milk_screen` -> `milkScreenLivestock` -> seeded draw keyed by year/day/phase.
- **Persisted before/after**: `antibioticScreenPositive: true` -> `false` on any later phase/day draw above the probability; no cash is debited and no record is kept. With `priorRisk = 0.5` while positive, about half of attempts clear it, and four phases per day give about 94% same-day clearance.
- **Ledger/NAV effect**: milk sale reopens without a lab cost; the positive screen carries no durable consequence.
- **Evidence**: source-verified.
- **Fix**: charge a lab fee once per herd-day (e.g. `RESIDUE_TEST_FEE_CENTS`) and persist a screen history; accept a negative only after the hold or a paid re-sample, never by a free reroll.
- **Positive regression**: a positive herd calls `milk_screen` in all four phases: at most one attempt runs per day and the rest are refused or charged. **Negative**: a negative herd is unchanged.

## DC-11 (Low) - `dumpedMilkLossCents` treats milk product units (lb) as kg, distorting the dump loss pair

- **Where**: `src/farmbench/engine/dairy-operations.ts#dumpedMilkLossCents`; caller `src/farmbench/engine/livestock-tick.ts#finalizeHerdTick`.
- **Caller chain**: Night full dump -> `dumpedMilkLossCents({productUnits: heldUnits})` -> `losses` debit / `livestock_sales` credit.
- **Persisted before/after**: `heldUnits` is pounds, but the helper computes a cents-per-kg base (`classIii * 2.2046 / 100`) and multiplies pounds, so the posted amount is about `2.2x` the per-pound value.
- **Ledger/NAV effect**: the pair is NAV-neutral (equal debit and credit), but gross revenue and expense are overstated and any income-based readout is distorted.
- **Evidence**: source-verified.
- **Fix**: divide `productUnits` by `MILK_LB_PER_KG` before pricing, or use the catalog per-pound value directly.
- **Positive regression**: dumping `100 lb` posts the per-pound value. **Negative**: zero units posts nothing.

## DC-12 (Low) - Milk hold/screen are not alerted and the milk component readout is never populated

- **Where**: `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts`; `src/farmbench/engine/observe.ts#HerdObservation` (`milk`, `milkHold`); `componentTestYearIndex/Day` has no writer.
- **Caller chain**: `buildObservation` -> herd detail and alerts.
- **Persisted before/after**: `milkFatPct`/`milkProteinPct` exist on the herd but `componentTestYearIndex/Day` stay undefined, so the `milk` block never appears; an active `milkHoldUntilTick` and `antibioticScreenPositive` produce no alert row.
- **Ledger/NAV effect**: none directly; it delays the agent's response and so indirectly raises loss.
- **Evidence**: source-verified.
- **Fix**: stamp `componentTestYearIndex/Day` at the SCC test and at collection, and add an enterprise alert for an active milk hold/positive screen naming `manage_livestock action=standstill_status` or `milk_screen`.
- **Positive regression**: an HPAI-held herd raises a hold alert before the Night dump. **Negative**: a clean herd raises none.
