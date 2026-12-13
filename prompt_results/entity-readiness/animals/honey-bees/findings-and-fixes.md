# Findings and fixes - honey bees

Source-only audit. No runtime probe. Severity: Critical / High / Medium / Low.

| ID | Severity | One line |
|---|---|---|
| HB-01 | High | Wildflower bloom calendar is compared with crop-year run days on a January-based month scale |
| HB-02 | Medium | Contract settlement requires current-day flowering on top of recorded bloom overlap |
| HB-03 | Medium | Booking-deposit cash gate contradicts the cash-receipt ledger posting |
| HB-04 | Medium | Calendar-fallback pollination offers can never settle as delivered |
| HB-05 | Medium | Split recovery gate reads `lastSplitTick`, which nothing writes |
| HB-06 | Medium | Bee chores check worker availability but never consume hours or post wages |
| HB-07 | Low | `deriveSplitReady`/`splitRecoveryUntilTick` have no live caller; lat doc claims they reach observation |
| HB-08 | Low | `buy_livestock` bees redirect is unreachable behind the schema union |
| HB-09 | Low | Catalog pollination fee (5,000c) is never read |
| HB-10 | Low | `manage_bees` has no input schema; sell aliases dead-end; harvest `sell` flag ignored |
| HB-11 | Low | Declared water-action fields are dead state |
| HB-12 | Low | No apiary/hive predation seam |
| HB-13 | Low | `deriveWinterRisk` survivor branch is unreachable; survivor count copied per entry |
| HB-14 | Low | Potato is a bloom crop with zero pollination sensitivity |
| HB-15 | Low | Population asymptotes at 1, so `population <= 0` death branches are unreachable |
| HB-16 | Low | Winter-killed colonies leave the apiary ledger asset uncredited |

Counts: 1 High, 5 Medium, 10 Low.

## HB-01 (High) - Bloom calendar day-basis mismatch

- **Where:** `src/farmbench/engine/bees.ts#apiaryBloomActive` (`(window.startMonth - 1) * 30 + window.startDay`), consumed by `createApiarySystem`, `manageApiaryContracts`, `apiaryAlerts` and `src/farmbench/engine/observe-views.ts` (`bloomCalendar`).
- **Why:** run day 1 is March 1 (`src/farmbench/core/calendar.ts#CROP_YEAR_MONTHS` starts at March and `calendarDateFromRunDay` walks that order). Treating the same number as a January-based day shifts every window by about two months: dandelion (4/15-5/20) is active on run days 105-140 (June 13-July 18), goldenrod (8/25-10/15) on 235-285 (Oct 5-Nov 24). During the real spring bloom the engine applies `WILDFLOWER_GAP_FACTOR` 0.55 to every colony's nectar, and it removes that penalty in late autumn.
- **Exact fix:** convert each window with `runDayFromCalendarDate(window.startMonth, window.startDay)` / `runDayFromCalendarDate(window.endMonth, window.endDay)` from `src/farmbench/core/calendar.ts`, or convert the run day with `janDayOfYearFromRunDay(day)` before the `(month-1)*30` comparison. Do the same in the observation `bloomCalendar` projection so alerts and readouts agree.
- **Positive regression:** for run day `runDayFromCalendarDate(4, 15)` (April 15), `apiaryBloomActive` returns true; a seam colony with a non-blooming field keeps multiplier 1 instead of 0.55.
- **Negative regression:** run day `runDayFromCalendarDate(12, 1)` (December 1) returns false; and the same day/window pair computed both ways agrees with `calendarDateFromRunDay`.

## HB-02 (Medium) - Delivered contract under-paid when bloom ends before `endDay`

- **Where:** `src/farmbench/engine/bees.ts#createApiarySystem` (`deliveredColonyIds`: `if (!flowering || (contract.bloomOverlapDays ?? 0) <= 0) return false`).
- **Why:** `bloomOverlapDays` already records the days inside the window when the target field was flowering. Requiring the field to still be flowering on the settlement day rejects a contract that delivered service but whose bloom ended earlier, and it settles at the 25% booking share.
- **Exact fix:** treat recorded overlap as the delivery evidence: `if ((contract.bloomOverlapDays ?? 0) <= 0) return false`, and keep a separate live-colony/health check. If a same-day check is wanted for quality, use it to scale `feeFactor`, not to erase delivery.
- **Positive regression:** a contract whose field flowered 5 days mid-window but is vegetative at `endDay` settles as `delivery` with `fulfilledColonies > 0`.
- **Negative regression:** a contract with zero overlap still settles as `booking` with `settlementCents = round(fee * colonies * 0.25)`.

## HB-03 (Medium) - Deposit gate and deposit posting disagree

- **Where:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` (cash check with `enablingTool: sell_product` at ~470-480; posting `cash` debit / `custom_work` credit at ~520-540).
- **Why:** for a `rent-out` contract the 25% booking deposit is posted as a cash receipt (debit cash increases the asset), and settlement pays `settlement - deposit`. But acceptance is refused unless `state.finance.cashCents >= feeDepositCents`, and the rejection tells the agent to sell product or borrow - i.e. it treats the deposit as a payment. A cash-poor farm cannot accept an income contract.
- **Exact fix:** pick one basis. If the deposit is an advance received (current posting), remove the cash sufficiency gate for `rent-out` acceptance (keep the ledger once-key). If it is a deposit paid, post `cash` credit / `custom_work` debit and change settlement to pay the full `settlementCents` (not the difference).
- **Positive regression:** a farm with 0 cash can accept a rent-out offer, posts the deposit once, and settles to the full fee.
- **Negative regression:** replays of accept/cancel/settle never post a second deposit, refund or settlement (once-keys).

## HB-04 (Medium) - Calendar-fallback contract cannot deliver

- **Where:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers` (offer without `fieldId`), `manageApiaryContracts` (seams only written when `offer.fieldId !== undefined`), `createApiarySystem` (delivery requires a seam field).
- **Why:** the fallback offer is advertised with a real fee, but acceptance creates no field seam, so `deliveredColonyIds` is always empty and the contract pays only the 25% booking share.
- **Exact fix:** either mark the fallback offer `observationOnly`/booking-only in the offer and description, or let delivery count live healthy colonies when the contract names no field (and document that no crop-yield link exists).
- **Positive regression:** accepting the fallback either is refused as observation-only, or settles as delivery when the colonies are alive.
- **Negative regression:** a fielded contract still settles only against its field's bloom overlap.

## HB-05 (Medium) - Split recovery gate has no writer

- **Where:** `src/farmbench/engine/apiary-gates.ts#splitGate` (`entry.lastSplitTick > ticks`), `#splitRecoveryUntilTick` (no caller), `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesSplit`.
- **Why:** `lastSplitTick` is declared by module augmentation and read by the gate, but no handler writes it. The "inside split recovery" blocker can never fire, so a colony can be split repeatedly as long as population/syrup/health pass.
- **Exact fix:** after a successful split, set `lastSplitTick: splitRecoveryUntilTick(state.clock.ticks, rules.requeening_recovery_days)` on the parent entry (and persist it through the invariant schema), or remove the gate and the field if unlimited splits are intended.
- **Positive regression:** a second split in the recovery window is refused with a `splitBlockers` reason naming recovery.
- **Negative regression:** a split after the window succeeds and the blocker clears.

## HB-06 (Medium) - Chores do not consume labour

- **Where:** `src/farmbench/engine/labor-system.ts#beeChoreWorkerAvailable`, `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#beeChoreBlocked`, the `manageBees*` handlers, `src/farmbench/tools/livestock/registry-livestock-bees.ts#withApiaryChoreCount`.
- **Why:** availability is a pure predicate. Feeding, watering, treating, requeening, splitting, placing and cleaning never reduce a worker's available hours or post a wage; only harvest posts extraction labour and reposition posts a move cost. The per-phase cap is soft: the ninth chore pays one overtime entry and later chores in the same phase are free.
- **Exact fix:** reserve the chore hours on the chosen worker (or post a `labor` debit / `cash` credit at the loaded rate per chore) and charge overtime per excess chore (`choreCount - APIARY_CHORE_PHASE_CAP`) instead of once per phase. For an owner-only farm, publish the wellbeing recovery action instead of `rest_worker`.
- **Positive regression:** two 2-hour chores leave the worker with 4 fewer available hours and post 4 hours of labour cost; a 10th chore posts a second overtime charge.
- **Negative regression:** a blocked chore charges nothing and names a reachable recovery tool.

## HB-07 (Low) - Uncalled split helpers

- **Where:** `src/farmbench/engine/bees.ts#deriveSplitReady`, `src/farmbench/engine/apiary-gates.ts#splitRecoveryUntilTick`; `lat.md/livestock.md` says both readiness helpers reach `ApiaryObservation`.
- **Why:** no caller; observation uses `splitGate`. Two gates can drift.
- **Exact fix:** delete `deriveSplitReady` and have `splitGate` be the only authority (or implement `deriveSplitReady` as a thin call to `splitGate`), then correct the lat doc (not during this audit).
- **Positive regression:** one published readiness value; observation and the split handler agree for every state.
- **Negative regression:** a state with 9,000 population is not ready in either place.

## HB-08 (Low) - Unreachable bees redirect

- **Where:** `src/farmbench/tools/livestock/livestock.ts` (`buy_livestock` species union filters `bees`), `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (`USE_APIARY_TOOL`).
- **Why:** schema validation rejects `bees` before the handler's specific redirect runs, so the agent gets a generic validation error.
- **Exact fix:** include `bees` in the schema union and let the handler return `USE_APIARY_TOOL` with `enablingTool: manage_bees action=establish`, or remove the dead handler branch and document the exclusion in the description.
- **Positive regression:** `buy_livestock {species: bees}` returns `USE_APIARY_TOOL`, not a schema error.
- **Negative regression:** no apiary colony is created by the livestock path.

## HB-09 (Low) - Dead catalog fee

- **Where:** `src/farmbench/catalog/data/apiary/apiary.json` (`pollination_fee_cents_per_colony: 5000`), `src/farmbench/catalog/schemas.ts#ApiaryCatalogSchema`; offers use `calibratedPollinationFeeCentsPerHive()` (7,750c midpoint).
- **Why:** no TypeScript reader; two fee bases exist and only one is live.
- **Exact fix:** consume the catalog value in `pollinationOffers` (with the calibrated band as a clamp), or remove the field from schema and data.
- **Positive regression:** changing the catalog fee changes the offered fee.
- **Negative regression:** the offer fee stays inside the calibrated 6,500-9,000c band.

## HB-10 (Low) - Permissive tool surface and dead aliases

- **Where:** `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` (no `inputSchema`), `#invokeApiaryTool`, `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore`.
- **Why:** `manage_bees` is `permissive` (no schema) while advertising a long action list. `sell_honey`/`sell`/`trade` check the honey hold and then fall through to `VALIDATION_ERROR`; `harvest` with `sell: true` runs the hold check but harvest ignores `sell`.
- **Exact fix:** publish an input schema covering every action and alias; route the sell aliases to the honey sale outlet or reject them with a specific code; implement or reject `sell` on harvest.
- **Positive regression:** `manage_bees {action: sell_honey}` either sells the lot through the same gates as `sell_product` or returns a specific "use sell_product" code.
- **Negative regression:** `manage_bees {action: harvest, sell: true}` never bypasses the withdrawal/residue hold.

## HB-11 (Low) - Dead water bookkeeping

- **Where:** `src/farmbench/engine/bees.ts#ApiaryState` (`lastWaterActionId`, `lastWaterYearIndex`, `lastWaterDay`).
- **Why:** no reader or writer; the water action uses a ledger once-key.
- **Exact fix:** write them in `manageBeesWater` (or remove the fields and the invariant allowances).
- **Positive regression:** after a water haul the fields record the action id/day and a same-day replay is refused.
- **Negative regression:** a different day or action id is accepted.

## HB-12 (Low) - No hive predation

- **Where:** `src/farmbench/engine/predation.ts#predationRisk` (takes only `HerdState`).
- **Why:** the predator engine has no apiary path, so bears/raccoons/skunks cannot damage hives.
- **Exact fix:** add an apiary hazard derived from the existing predator profiles (season, distance to wild land) applied as a bounded hive-value/health loss, or document that hives are predator-proof.
- **Positive regression:** a night in a high-risk season can damage a hive and emit a specific notice.
- **Negative regression:** an electric-fence/stand control reduces the loss to zero.

## HB-13 (Low) - Unreachable winter-risk branch

- **Where:** `src/farmbench/engine/bees.ts#deriveWinterRisk` (`entry.springSurvivors !== undefined && entry.springSurvivors <= 0`), written at `createApiarySystem` (`springSurvivors: survivors.length`).
- **Why:** the count is copied onto each surviving entry, so it is always >= 1 while any entry exists; the branch cannot be true, and every entry carries the same farm-wide count.
- **Exact fix:** store a per-colony survivor boolean, or drop the branch; if a farm-wide count is intended, read it from a single place.
- **Positive regression:** a colony that lost its queen and stores but survived winter is not marked high risk by survivors alone.
- **Negative regression:** feed deficit + mites still returns `high`.

## HB-14 (Low) - Potato bloom without pollination

- **Where:** `src/farmbench/engine/bees.ts#CROP_POLLINATION` (no potato), `src/farmbench/engine/apiary-quality.ts#BLOOM_CROPS` (includes potato).
- **Why:** placing hives by a potato field is advertised as bloom siting, but sensitivity and required hives are 0, so `pollinationFactor` returns 1.
- **Exact fix:** either add potato to `CROP_POLLINATION` with the intended density/sensitivity (the prompt expects 0.5) or remove it from `BLOOM_CROPS`.
- **Positive regression:** hives beside a flowering potato field change its pollination factor.
- **Negative regression:** a non-host grain crop still returns factor 1.

## HB-15 (Low) - Population floor

- **Where:** `src/farmbench/engine/bees.ts#updateColony` (`Math.round(population * (1 - mortalityRate))`), starvation paths in `createApiarySystem`/`bees-winter-storage`.
- **Why:** at population 1 the rounded result is 1 for every catalog rate, so the `population <= 0` branches (dead alert, `NO_LIVE_COLONY`, harvest skip) are unreachable without external state.
- **Exact fix:** floor to zero below a viable threshold (e.g. `if (next < 1) next = 0` before rounding, or treat population < 100 as dead) and let existing checks fire.
- **Positive regression:** a starved colony reaches population 0 and is reported dead/removed from effective hives.
- **Negative regression:** a healthy colony never rounds down to 0.

## HB-16 (Low) - No winter write-off posting

- **Where:** `src/farmbench/engine/bees.ts#createApiarySystem` (winter-loss filter), `#disposeColony` (posts losses/apiary).
- **Why:** winter loss removes hives without a ledger entry while disposal credits the apiary asset account; the asset account keeps the lost value (NAV uses colony state, so scoring is unaffected).
- **Exact fix:** post a `losses` debit / `apiary` credit for the removed colonies' value in the same winter settlement, once per colony-year.
- **Positive regression:** after winter loss the apiary asset account drops by the removed value and NAV and ledger agree at the year boundary.
- **Negative regression:** a year with no losses posts nothing.
