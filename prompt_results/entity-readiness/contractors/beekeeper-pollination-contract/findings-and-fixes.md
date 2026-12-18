# Findings and fixes - beekeeper pollination contract (`neighbour-apiary`, `manage_bees`)

Fixed audit parameters: seed `contractors-beekeeper-pollination-contract`, ruleset `realism_v1` (zones/grid on), opening `buildStartingState(catalog)` on the default home-place farm, horizon 365 days / 1,460 ticks. No runtime probe was performed: `bun test`, the check chain, a live model provider and a dispatcher probe were forbidden. Every finding is **source-verified** unless it says otherwise; committed artifacts (repo docs/tests) are dated evidence only.

Counts: **Critical 1 - High 6 - Medium 13 - Low 8 = 28.**

---

## Critical

### BEE-C1 - The contract is booked as farm income while the pollination is consumed by the farm's own field

- **Evidence:** `accept_contract` always writes `direction: 'rent-out'` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:491`) and posts the 25% deposit as cash **debit** / `custom_work` **credit** - a cash inflow and income (`:520-540`). Settlement reads `rentedOut = contract.direction === 'rent-out'` and books `pollinationRevenue` (`src/farmbench/engine/bees.ts:1819-1824`), posting cash debit / `custom_work` credit (`:1924-1935`). The colonies named are the farm's own (`registry-apiary-contracts.ts:436-444`) and the field is the farm's own (`:502-503`, `:505-519`), so the farm is paid for pollinating itself. No code writes `direction: 'rent-in'`; the expense branch (`src/farmbench/engine/bees.ts:1936-1947`) has no producer. The affordability check also refuses when cash is below the deposit (`registry-apiary-contracts.ts:470-480`) as if paying, contradicting the posting that increases cash.
- **Consequence:** A farm can establish colonies, accept a contract on its own field, collect a 25% deposit immediately and the remainder at settlement, and still receive the pollination yield benefit. Cash and NAV rise for a service no external counterparty paid for, and the advertised "lease beekeeper colonies" cost is never charged. This is a money-mint/economic inversion in the entity's core loop, and it makes any measured profitability incomparable to the intended pollination purchase.
- **Fix:** Decide the counterparty model and enforce it in `manageApiaryContracts`:
  - rent-in (the prompt persona): set `direction: 'rent-in'`, post `contractor_expense` debit / cash credit (or an accounts-payable accrual) for the fee, remove the cash-`<`-deposit refusal or invert it into a cash check for the true outflow, and settle the full `feeCentsPerHive x hiveCount` (or the priced factor) as a cost; or
  - rent-out (the farm is the beekeeper): keep the income posting but do not seam the farm's own field to the farm's own colonies - deliver to a neighbour/other-owner field and credit that owner's crop, or remove the farm-side pollination benefit.
  Add a single `pollinationDirection` authority used by both the deposit and the settlement so the affordability check and the posting cannot disagree.
- **Positive regression:** In a fixed-seed run, accepting one 30-hive offer reduces farm cash by exactly the contract fee (rent-in) **or** pays exactly the fee with no farm-field pollination increase (rent-out); `contractor_expense` or `custom_work` moves by the identical amount once.
- **Negative regression:** A replay of the same Night, or a second accept of the same offer, posts nothing; a farm with zero cash cannot accept a rent-in contract, and a farm with zero cash *can* accept a rent-out contract if that is the chosen model.

---

## High

### BEE-H1 - A contract that delivered the whole bloom can settle booking-only because settlement requires flowering on `endDay`, the 70% GDD boundary

- **Evidence:** The offer's `endDay` is the projected day the stand reaches `gddTarget * 0.7` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:97-108`). `STAGE_GDD_FRACTIONS` ends `flowering` at `0.7`, so `stageForGdd` returns `grain_fill` at and above it (`src/farmbench/engine/phenology.ts:180-189`, `:534-548`); agronomy advances the stand before the apiary system runs each phase (`src/farmbench/engine/tick.ts:26-43`). Settlement counts a colony delivered only if the stand is `flowering` on `endDay` (`src/farmbench/engine/bees.ts:1712-1736`). With a constant daily GDD (the offer's own assumption) the stand is always at or past 0.7 on `endDay`, so delivery would always fail; delivery succeeds only when actual GDD runs slower than the offer-day estimate.
- **Consequence:** For a normal annual stand, a correctly executed contract - colonies on the field for the entire bloom - settles as `booking` at 25% of the fee whenever the season is as warm as the offer day projected. The `bloomOverlapDays` evidence that the bees were present is recorded but not used for the delivery decision. (Repeat-cut flower stands hold `flowering` across their cut window, so they can be an exception to the stage boundary.)
- **Fix:** In `createApiarySystem`, decide `fulfilledColonies` from per-colony overlap evidence (`bloomOverlapDays` or a persisted per-colony flowering-day set) rather than the stand stage on `endDay`; alternatively close the offer at `0.7` minus a margin and settle on the last day the stand was flowering. Persist the per-colony overlap so the decision cannot be re-derived differently on replay.
- **Positive regression:** A pumpkin stand flowering days 100-110 with `endDay: 110` settles `delivery`, `fulfilledColonies = hiveCount`, even though the night tick advances the stand to `grain_fill`.
- **Negative regression:** A stand that never flowered inside the window settles `booking` at exactly 25% and does not move beekeeper standing.

### BEE-H2 - The provider-facing `manage_bees` schema omits `hiveCount` and `colonyId`, so a native caller cannot accept a contract or name a colony

- **Evidence:** The live `exportToolSchemas()` entry for `manage_bees` admits only `action, cancelFeeCents, colonies_foraging, contract_id, extraStorageKg, from_day, inspect, offerId, smokeIndex, smokeTaintPct, storageBookedLb, supers_on, verb, dry_run` (runtime export of `src/farmbench/tools/registry.ts#exportToolSchemas`). The accept handler requires a positive integer `hiveCount` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:348`, `:414-420`), and most colony actions require `colonyId` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:96-97` and throughout). The narrowing filter keeps only keys whose words appear in the tool description (`src/farmbench/tools/registry.ts:392-413`); the description never says "hive" or "colony id". The repo's own test expects `hiveCount` and `site` to be present (`tests/unit/tools/wave-a-schema-fallbacks.test.ts:29-37`), so source and test disagree.
- **Consequence:** A schema-driven native provider cannot express `accept_contract` at all (missing required `hiveCount`), cannot name a colony for care/placement actions, and cannot filter offers by field or crop. Text-channel calls can still pass the keys because the apiary dispatch schema is open (`src/farmbench/tools/registry.ts:260-279`), so the surface is inconsistent rather than uniformly usable.
- **Fix:** Give `manage_bees` a hand-written closed `inputSchema` (or a `TOOL_ARG_KEYS_BY_NAME` entry plus `REQUIRED_TOOL_ARGS`) that admits `offerId`, `hiveCount`, `fieldId`, `cropId`, `contractId`, `colonyId` and the apiary action arguments, with action-scoped required alternatives: `accept_contract` -> `offerId` + `hiveCount`; `cancel_contract` -> `contractId`. Do not keep `cancelFeeCents` unless the handler reads or echoes it (see BEE-L2).
- **Positive regression:** `exportToolSchemas()` for `manage_bees` contains `hiveCount`, `colonyId`, `fieldId` and `cropId`; a native `accept_contract` call validates and dispatches.
- **Negative regression:** `accept_contract` without `hiveCount` fails as `VALIDATION_ERROR` at `/hiveCount` before any state change; a non-integer `hiveCount` fails the same way.

### BEE-H3 - The neighbour apiary is not the service counterparty; every offer and reservation is the farm's own apiary

- **Evidence:** `Willow Creek Apiary` is only a `NeighbourState` (`src/farmbench/catalog/data/community/neighbours.json:29-38`; `src/farmbench/engine/scenario.ts:752-765`). Offer capacity is `state.apiary` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:153-166`); accepted colonies are `state.apiary` entries (`:436-444`); establish creates the farm's colonies and charges the farm 25,000c (`src/farmbench/tools/livestock/registry-livestock-bees.ts:277-354`). Nothing models neighbour-owned colonies, and the only neighbour interaction is generic product trade (`src/farmbench/engine/community.ts:99-102`). The profit lever claims "lease beekeeper colonies for bloom" (`src/farmbench/engine/profit-opportunities.ts:155-159`).
- **Consequence:** An agent following the advertised opportunity expects to buy pollination from Willow Creek Apiary, but finds it must first buy its own colonies; the neighbour's identity, distance and standing never enter offer pricing or capacity. The entity as described in the prompt cannot be played; only the farm-as-beekeeper variant exists.
- **Fix:** Either add neighbour-owned apiary capacity and a rent-in booking that pays Willow Creek Apiary (with its standing/distance pricing the offer), or rename the lever and contract to "rent your colonies out" and document that the farm is the beekeeper. Bind the offer's counterparty id so `inspect_contracts` names who is on the other side.
- **Positive regression:** With a beekeeper neighbour and no farm apiary, `offers` returns at least one offer priced from the neighbour's capacity, and accepting it debits cash and credits the beekeeper.
- **Negative regression:** With no beekeeper neighbour, no beekeeper-sourced offer exists even if the farm has 30 colonies.

### BEE-H4 - Calendar/nectar offers accept hives with no field binding: no pollination can be delivered, yet honey is suppressed all season and only the 25% booking fee is paid

- **Evidence:** Calendar offers carry no `fieldId` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:194-207`); the seam loop skips every colony when `offer.fieldId === undefined` (`:508-509`). Settlement's delivered set requires a seam field (`src/farmbench/engine/bees.ts:1712-1736`), so fulfilment is zero and the booking fallback pays 25% (`:1805-1809`). Meanwhile `nectarFlow` is zero for every rented colony inside the window (`:1291-1304`), and honey harvest excludes them (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:93-100`). The window for calendar offers is the whole nectar season 60-240 (`src/farmbench/catalog/data/apiary/apiary.json:14-15`).
- **Consequence:** The agent can pay nothing but lose an entire season of honey (55-75 lb/hive calibrated) for a 25% fee and no pollination. It is a strictly dominated trap that the offer text does not disclose.
- **Fix:** Refuse to accept an offer with no `fieldId` unless a target field is supplied and seams are written (use the accept `fieldId` argument as the binding target rather than only a filter); or do not suppress nectar/harvest for colonies on an undelivered calendar contract. Publish the expected honey opportunity cost beside the offer.
- **Positive regression:** Accepting a calendar offer with an explicit `fieldId` writes seams and can settle `delivery` when that field blooms.
- **Negative regression:** Accepting a calendar offer with no field either fails with `FIELD_REQUIRED` before any state change, or leaves honey production unaffected.

### BEE-H5 - The settlement risk string prices an offer-time projection, not the earned basis; every accepted field offer is fixed at 0.85 and a missing risk pays 1.0

- **Evidence:** Risk labels are generated from the stand stage at offer time (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:124-130`). Accept rejects `observationOnly` and any same-year offer whose `startDay <= today` (`:399-413`), so in engine-produced state an accepted field offer can never carry `crop in bloom` (that label requires a flowering stand, whose start is `today - 7`) and can never carry `projected window elapsed` (`endDay` falls back to at least `today + 14`). Every accepted field offer is therefore `projected bloom from <pre-flowering stage>`, which maps to `0.85` (`src/farmbench/engine/bees.ts:466-474`). Settlement prices that label (`:1780-1782`), reports a mismatch with the delivery basis only as a note (`:1841-1875`), and a contract seeded without a risk gets the best factor `1` (`:466-469`). The calendar fallbacks (`0.9`/`0.8`) settle booking-only, where the factor is unused.
- **Consequence:** The risk table never distinguishes a real bloom from a calendar guess in any priced contract. A delivered contract is always docked at least 15% for a risk that did not materialise, and a contract with no recorded risk out-earns a real one.
- **Fix:** Compute the risk factor after delivery from persisted evidence (per-colony overlap days, stand flowering days, forage at delivery) and default a missing risk to a neutral or worst value, never the best. Keep the offered label as a disclosure, not the price.
- **Positive regression:** A contract delivered during the full bloom settles with factor 1.0 and pays the full `fee x fulfilled`; a no-overlap contract settles booking at 25%.
- **Negative regression:** A contract with `settlementRisk` absent does not settle above the same contract labelled `nectar season fallback`.

### BEE-H6 - A contract signed for next year cannot be cancelled until next year, while it blocks the apiary

- **Evidence:** `cancel_contract` refuses unless `clock.yearIndex === contract.yearIndex` and `day < endDay` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:273-286`). Offers for the following year can be accepted in the current year (`:144-152`, `:399-413`), and acceptance reserves the named colonies against sale, disposal and split (`src/farmbench/engine/bees.ts:2085-2091`, `:2149-2156`; `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:993-1001`).
- **Consequence:** One accept call can lock every named colony for the rest of the year with no in-year exit; the advertised `cancel_contract` returns `POLLINATION_WINDOW_ELAPSED` for a contract the same tool created.
- **Fix:** Compare absolute days (`contract.yearIndex * 365 + startDay` vs the current clock ordinal) instead of year equality, so any contract before its start can be cancelled. Persist the acceptance ordinal for the same comparison.
- **Positive regression:** Accept a year-1 offer on day 300 of year 0, cancel on day 301, get `CONTRACT_CANCELLED`, a full deposit refund, and the colonies available for sale/split again.
- **Negative regression:** A contract inside its window still refuses cancellation at and after `endDay`.

---

## Medium

### BEE-M1 - Bloom-overlap days accrue for a contract in a year it is not active

- **Evidence:** `contractsWithOverlap` checks only `status`, `day >= startDay` and `day <= endDay`, never `contract.yearIndex === completedClock.yearIndex` (`src/farmbench/engine/bees.ts:1559-1580`). Next-year contracts can be accepted before their window (BEE-H6 evidence).
- **Consequence:** A year-1 contract accepted in year 0 accumulates `bloomOverlapDays` from year 0's crop, inflating its delivery evidence in year 1 (and persisting the inflated count).
- **Fix:** Add the year check to the overlap condition and store overlap per `yearIndex` (reset when the contract year advances).
- **Positive regression:** A year-1 contract accepted in year 0 has `bloomOverlapDays` 0 until year 1.
- **Negative regression:** A current-year contract still accrues one day per flowering day.

### BEE-M2 - Cross-year contracts are not tied to the stand or crop they were offered for

- **Evidence:** `accept_contract` stores `cropId` and `fieldId` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:502-503`), but settlement never reads `contract.cropId`; `deliveredColonyIds` checks only that the seam field's stand is non-failed and pollination-sensitive (`src/farmbench/engine/bees.ts:1712-1736`). `bloomOverlapDays` counts any flowering field (`:1568-1577`). `requiredHives`/`acres` are also frozen from the offer year (`registry-apiary-contracts.ts:495-501`).
- **Consequence:** A next-year contract sold against pumpkin can be paid by a canola stand (or any other sensitive crop) on the same field, using pumpkin's required-hive count and acres.
- **Fix:** At settlement require the seam field's stand to match the contract's `cropId` and the offer's stand identity (planting year/stand id), or re-derive the coverage requirement from the target-year stand.
- **Positive regression:** A year-1 pumpkin contract settles only against a year-1 pumpkin stand.
- **Negative regression:** A year-1 contract whose field is canola settles booking-only with a `STAND_MISMATCH` note.

### BEE-M3 - Cancelling a contract destroys pre-existing apiary seam details

- **Evidence:** Cancel filters out the entire seam record for every released colony (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:287-290`), including `siteKind`, `standId`, `standPlanId`, extraction/storage capacity and buyer channel written before the contract (`src/farmbench/engine/state/foundation-seams.ts` `ApiarySeamState`).
- **Consequence:** A colony briefed to a forage field with a stand plan loses that placement and those capacities when a contract is cancelled, not just the contract-added field binding.
- **Fix:** Snapshot the prior seam per colony on acceptance (or store the contract-added field separately) and restore it on cancel; remove only the `fieldId` the contract set.
- **Positive regression:** Colony briefed to field A with `siteKind: near_bloom`, accept for field B, cancel -> seam is back to field A with `siteKind` preserved.
- **Negative regression:** A seam created by the contract itself is fully removed on cancel.

### BEE-M4 - Apiary buyer standing counts booking-only settlements as delivered, and missed contracts can never count

- **Evidence:** `derivedApiaryBuyerStanding` counts every `status === 'settled'` contract as `deliveredContracts` (`src/farmbench/engine/specialty-contracts.ts:139-148`), including `settlementKind: 'booking'` with `pollinationDelivered: false`. `missedContracts` requires an accepted contract with `endDay < clock.day` in the same year (`:143-148`), but settlement at `endDay` Night converts it to `settled` first (`src/farmbench/engine/bees.ts:1703-1711`). `withDerivedApiaryStanding` writes it every tick (`src/farmbench/engine/bees.ts:1905-1909`) and `buyerStanding` prices honey channels (`src/farmbench/engine/apiary-quality.ts:549-601`).
- **Consequence:** A failed pollination contract improves honey buyer standing; the missed-contract penalty is dead code, so the advertised fulfilment ratio only ever rises.
- **Fix:** Count `deliveredContracts` only when `pollinationDelivered === true`; count booking-only or expired contracts as `missedContracts`; derive missed from settled contracts with `fulfilledColonies === 0`, not from an accepted contract past `endDay`.
- **Positive regression:** One booking-only settlement leaves the buyer score unchanged or lower, never higher.
- **Negative regression:** One delivered contract still raises it.

### BEE-M5 - Contract spray evidence treats any spray in the window as a bloom breach

- **Evidence:** `contractBloomSpray` accepts any `spray_field` work order on the field in the contract window with status `active` or `complete`, using `lastProgressTick ?? createdTick`, without checking product mode, stage at application, or actual progress (`src/farmbench/engine/apiary-gates.ts:159-181`). The 25% fee dock follows in `beekeeperFallout` (`src/farmbench/engine/apiary-quality.ts:1061-1078`; `src/farmbench/engine/bees.ts:1748-1765`).
- **Consequence:** A herbicide or fungicide pass, or an active spray with no work done, docks the pollination fee as if it were a bloom insecticide; conversely the harvest hazard path (`beeHazardYieldFactor`) is insecticide- and stage-aware, so the two spray authorities disagree.
- **Fix:** Require `productMode(productId) === 'insecticide'`, flowering at the applied tick (persisted stage stamp), and real progress (`lastProgressTick` only) before counting a breach; reuse the same helper as `harvestBeeHazardFactor`.
- **Positive regression:** A herbicide pass inside the window leaves `beekeeperFeeDockShare` at 0.
- **Negative regression:** A completed insecticide at flowering inside the window still docks 25% and records the order id.

### BEE-M6 - Accepted contracts have no deadline, status countdown or settlement notice in observation

- **Evidence:** `apiaryAlerts` has no contract branch (`src/farmbench/engine/bees.ts:841-966`); `ApiaryObservation` publishes no contract start/end/fee/status (`src/farmbench/engine/observe.ts:1662-1728`); only `APIARY_CONTRACT_CANCELLED` is emitted (`src/farmbench/engine/bees.ts:1035-1045`); `namedDeadlines` carries no apiary contract date. The only full read is `inspect_contracts` (`registry-apiary-contracts.ts:219-225`).
- **Consequence:** The agent can miss the settlement day or forget the reservation; there is no proactive signal that the contract is about to start/end or that it settled.
- **Fix:** Add an apiary contract alert/deadline row (start, end, fee, status, enabling tool) to `apiaryAlerts`/`namedDeadlines`, publish the contract summary on `ApiaryObservation`, and emit one `APIARY_CONTRACT_SETTLED` notice under a stable id.
- **Positive regression:** An accepted contract appears on the deadline wall with its `endDay` and settles with one notice.
- **Negative regression:** A settled contract does not re-notice on replay.

### BEE-M7 - `offers` returns an empty list with no reason or enabling tool when there is no apiary or no free colony

- **Evidence:** `maxHives === 0` returns `[]` before any fallback (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:161-167`); the offers response is only `{ offers }` (`:253`). The profit lever can advertise the contract with no apiary (`src/farmbench/engine/profit-opportunities.ts:563-575` requires only a beekeeper neighbour and a sensitive stand).
- **Consequence:** An agent sees `offers: []` and no hint that establishing colonies (`manage_bees action=establish`, 25,000c each) is the prerequisite; the opportunity is advertised but not actionable.
- **Fix:** Return a structured empty reason with `enablingTool: 'manage_bees action=establish'` (or the reservation that consumed capacity), and make the profit lever require an apiary.
- **Positive regression:** No apiary -> `offers: []` plus `enablingTool: manage_bees action=establish`.
- **Negative regression:** With one free colony the offers list is unchanged.

### BEE-M8 - Failed crop stands still generate and can accept pollination offers

- **Evidence:** The stand filter checks `cropStand`, `cropId` and sensitivity but not `stage === 'failed'` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:71-77`); settlement then refuses a failed stand as delivered (`src/farmbench/engine/bees.ts:1716`).
- **Consequence:** The agent can sign a contract on a dead crop and only ever get the booking fallback, while the colonies are reserved and honey is suppressed.
- **Fix:** Skip stands with `stage === 'failed'` (and `standStatus === 'failed'`) in `pollinationOffers`.
- **Positive regression:** A failed pumpkin stand yields no field offer.
- **Negative regression:** A healthy vegetative stand still yields its window.

### BEE-M9 - The field-status pollination deficit compares total hives with a per-acre requirement

- **Evidence:** `hivesRequired = requiredHivesPerAcre(stand.cropId)` is a per-acre rate, while `hives` is the total effective hive count; `deficit = roundedFactor < 1 || hives < hivesRequired` (`src/farmbench/tools/registry/observability.ts:797-818`).
- **Consequence:** For a 100-acre pumpkin field (100 hives needed) a single hive satisfies the `hivesRequired` comparison and the published `hivesRequired` number reads 1; the agent underestimates the shortfall (the factor still reflects it).
- **Fix:** Publish `hivesRequired = ceil(field.acres * requiredHivesPerAcre(...))` (and keep the per-acre rate separately).
- **Positive regression:** 100 ac pumpkin with 50 hives reports `hivesRequired: 100` and a deficit.
- **Negative regression:** 100 ac pumpkin with 100 hives reports no hive-count deficit.

### BEE-M10 - Hive credit ignores colony population

- **Evidence:** `effectiveHives` and `rentedHivesForField` use `healthPct / 100 * placementFactor` and only test `population > 0` (`src/farmbench/engine/bees.ts:785-794`, `:818-827`). `pollinationContribution` (health x population) is exported but has no production caller (`:441-444`).
- **Consequence:** A colony with population 1 and health 90 credits as 0.9 of a hive, so a contract can satisfy coverage with nearly empty hives, and a small colony polls as well as a full one.
- **Fix:** Weight the hive credit by a bounded population factor (e.g., `min(1, population / starting_population)`) in both helpers, using the catalog starting population; keep `pollinationContribution` as the shared authority.
- **Positive regression:** Two colonies at the same health but 1,000 vs 20,000 population yield different effective hives.
- **Negative regression:** A full-strength colony keeps its current credit.

### BEE-M11 - A delivery settlement can record less than the cash actually retained through the deposit

- **Evidence:** `nightPayable = max(0, settlementCents - depositAppliedCents)` (`src/farmbench/engine/bees.ts:1815-1818`), while `settlementCents` persists the smaller delivery formula (`:1844-1876`). The invariant re-derives that smaller figure (`src/farmbench/engine/state/invariants-livestock.ts:822-847`). Example: 1 hive on 100 ac pumpkin -> coverage 0.01 -> deposit 1,938c and delivery settlement about 66c at full forage; no clawback is posted.
- **Consequence:** `inspect_contracts` reports a contract payout far below the cash the farm kept, and `settlementKind: 'delivery'` plus `pollinationDelivered: true` overstate what was actually paid for.
- **Fix:** Persist `totalPaidCents = depositAppliedCents + nightPayableCents` and apply a booking floor (`max(settlement, booking)`) to `settlementCents`, or claw back the excess deposit; make the invariant re-derive the total.
- **Positive regression:** For any settled contract, `settlementCents === depositAppliedCents + nightPayableCents`.
- **Negative regression:** A full delivery still pays the delivery formula once.

### BEE-M12 - A cancelled offer stays advertised forever but can never be accepted again

- **Evidence:** The deposit once-key is `apiary:pollination-booking-deposit:<year+field>` and survives cancellation (`src/farmbench/engine/apiary-booking-fee.ts:26-34`); `pollinationOffers` regenerates the same offer (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:168-175`); accept returns `DUPLICATE_YEAR` (`:452-466`). Cancel removes the contract but not the marker (`:331-333`).
- **Consequence:** After any cancellation the agent sees a bookable-looking offer that always fails, and it cannot rebook that field/year even with fresh offer days.
- **Fix:** Mark the offer as `alreadyBooked`/`cancelledThisYear` in the offers output (reading the once-key), or allow a new deposit after a full refund with a distinct once-key generation.
- **Positive regression:** After cancel, `offers` either omits that field/year or labels it unbookable; a later year is bookable.
- **Negative regression:** The first accept of the year still posts exactly one deposit.

### BEE-M13 - One contract relabels every other field's current-season window as next year's

- **Evidence:** The offer generator shifts `yearIndex` for **all** fields whenever any contract exists for the candidate year (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:144-152`), while each window's `startDay`/`endDay` stays this season's GDD projection (`:94-108`).
- **Consequence:** After booking field A, field B's still-current bloom is offered as `yearIndex + 1` with this year's days; accepting it reserves colonies for next year and seams them now, and next year's stand may not match (BEE-M2). It also prevents a legitimate second field booking in the same season.
- **Fix:** Track bookings per field/year (e.g., `contracts.some(c => c.fieldId === fieldId && c.yearIndex === yearIndex)`) and shift only the booked field, or refuse the second same-year contract explicitly with a reason.
- **Positive regression:** Two fields with pumpkin stands produce two year-0 offers; accepting A leaves B's year-0 offer unchanged.
- **Negative regression:** A field with a year-0 contract does not produce a second year-0 offer.

---

## Low

### BEE-A1 - Pollination offers are not an exported engine symbol (carried from the previous pass)

- **Evidence:** `pollinationOffers` is module-private in `src/farmbench/tools/livestock/registry-apiary-contracts.ts:59-64`; only the tool can price an offer, so a read model or external caller cannot reproduce the quote.
- **Fix:** Export the pricing helper (move it to `src/farmbench/engine/bees.ts` or a dependency-free pricing module) or publish the quote with its inputs in the status payload.
- **Positive regression:** `get_apiary_quality`/status shows the same fee the accept path charges for the same seed/year.
- **Negative regression:** An unknown offer id is still refused without cash movement.

### BEE-L1 - `settlementRisk` is published by the apiary observation but missing from the `ApiaryObservation` type

- **Evidence:** `observe-views.ts` spreads `settlementRisk` into the row (`src/farmbench/engine/observe-views.ts:4485-4487`) but `ApiaryObservation` declares only `bloomOverlapDays` and `deliveryBasis` (`src/farmbench/engine/observe.ts:1687-1688`).
- **Fix:** Add `readonly settlementRisk?: string` to `ApiaryObservation`.
- **Positive regression:** A typed consumer can read `observation.apiary[0].settlementRisk`.
- **Negative regression:** Absent risk stays absent in the wire object.

### BEE-L2 - `cancelFeeCents` is a provider argument the handler never reads

- **Evidence:** The exported `manage_bees` schema includes `cancelFeeCents` (runtime schema export), but `cancel_contract` reads only `contractId` and always reports `cancellationFeeCents: 0` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:255-345`). In default mode the shared key set treats it as honoured (`src/farmbench/tools/input-schema-fallbacks.ts:680-698`); strict mode rejects it.
- **Fix:** Remove the key from the schema, or read/echo it in `ignoredArgs`; record the disposition in `AUDITED_TOOL_ARG_KEYS`.
- **Positive regression:** Passing `cancelFeeCents` returns it in `ignoredArgs` (or the key is absent).
- **Negative regression:** Cancellation still charges zero.

### BEE-L3 - The beekeeper counterparty is classified as generic `labour`

- **Evidence:** `counterpartyKind(COUNTERPARTY.beekeeper)` returns `'labour'` (`src/farmbench/engine/negotiation.ts:58-65`).
- **Fix:** Add a `beekeeper`/`apiary` counterparty kind and map it, or classify it as `buyer` when the contract is a pollination sale.
- **Positive regression:** `counterpartyKind('beekeeper') === 'beekeeper'` (or the chosen kind).
- **Negative regression:** Unknown ids still return `'unknown'`.

### BEE-L4 - Settled pollination contracts accumulate without bound

- **Evidence:** `apiaryContracts` retains every settled contract; `assertApiaryContracts` has no count cap (`src/farmbench/engine/state/invariants-livestock.ts:763-868`), unlike harvest summaries that keep four years (`src/farmbench/engine/harvest-summary.ts`).
- **Fix:** Retain the most recent N crop years (mirroring `HARVEST_SUMMARY_RETENTION_YEARS`) and prune older settled contracts, keeping once-keys in the ledger.
- **Positive regression:** After N+1 seasons `apiaryContracts` stays bounded and `inspect_contracts` shows the retained window.
- **Negative regression:** An accepted contract is never pruned.

### BEE-L5 - Potato has no hive requirement despite the documented 0.5

- **Evidence:** `CROP_POLLINATION` has no `potato` entry (`src/farmbench/engine/bees.ts:618-639`), so `requiredHivesPerAcre('potato') = 0` and sensitivity 0, while `harvestPollinationValueFactor` special-cases potato (`src/farmbench/engine/crop-completion-harvest.ts:246-248`); the catalog row is `pollination_effect: null` (`src/farmbench/catalog/data/crops/potato.json:71`). The prompt documents 0.5.
- **Fix:** Either add `potato: [0.5, <sensitivity>]` (and a catalog effect) or correct the documentation and remove the potato cap special case.
- **Positive regression:** Whichever authority is chosen, `requiredHivesPerAcre('potato')` matches the published value and the harvest cap is explained.
- **Negative regression:** Non-pollinated crops still return 0 and factor 1.

### BEE-L6 - Per-colony observation picks the first contract containing the colony, which may be an old settled one

- **Evidence:** `(state.apiaryContracts ?? []).find(c => c.colonyIds.includes(id))` (`src/farmbench/engine/observe-views.ts:4472-4475`) does not prefer an accepted/current contract.
- **Fix:** Prefer accepted contracts, then the highest `yearIndex`.
- **Positive regression:** With a settled year-0 and an accepted year-1 contract on one colony, the observation shows the year-1 risk/basis.
- **Negative regression:** A colony with one contract is unchanged.

### BEE-L7 - `inspect_contracts` is a handler action the tool description never names, and `action` is not an enum

- **Evidence:** The handler implements `inspect_contracts` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:219-225`) but the description lists only "list, accept and cancel_contract" (`src/farmbench/tools/livestock/apiary.ts:49-51`); the schema's `action` is a free string.
- **Fix:** Name `inspect_contracts` in the description or publish an action enum covering every routed action (`offers`, `accept_contract`, `cancel_contract`, `inspect_contracts`).
- **Positive regression:** The description/enum contains all four actions.
- **Negative regression:** An unknown action still returns `VALIDATION_ERROR`.
