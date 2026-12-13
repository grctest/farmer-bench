# Livestock, environment and manure

Animal care, waste, manure, sensing, marketing and water seams. Overall result: **functional with numeric-bound gaps** — references and economic relationships are checked, but several optional numeric fields accept non-finite values (`F-05`).

Docs: [[invariants#Invariants#Livestock and community]], [[invariants#Invariants#Sensing, water, waste, manure]], [[livestock-systems]], [[environmental-systems]], [[compliance-trade]], [[land-water#Water rights]].

## Livestock and apiary

Source: `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` (328-450), with `assertHousingInvariants` (`src/farmbench/engine/housing.ts:736-805`).

Enforced:

- Housing: herd `housingId`/`paddockId` must name an existing housing/paddock, housing ids unique and bounded (<=64), and per-housing occupancy must not exceed `capacityHead` (768-804). `validateHousingState`/`validatePaddockState` (317-363, 366+) reject unknown kinds, non-positive capacities/areas, and out-of-band conditions/forage.
- Vet scripts: bounded (<=24), unique ids, non-empty herd, closed kind, valid optional dates (330-347).
- Herd reserves/outputs finite and non-negative; `healthPct` finite 0..100; `sowHead` is a state-derived integer 0..`MAX_SOW_HEAD` = 8 (348-376).
- Vaccination records: <=5, unique pathogen text, valid date pairs, expiry not before issue, efficacy 0..1 (28-51).
- Husbandry depth: condition score 1..5, feed/water quality bands, colostrum/minerals counters, shelter kind, bounded movement ledger with unique ids and closed kinds (54-196).
- Colony: health 0..100, population/mite/honey finite, placement factor 0..2, `queenStatus === 'recovering'` iff `requeenUntilTick` present (377-435). `assertApiaryDepth` bounds grades, moisture/purity, buyer standing, geography basis and a bounded chain audit (453-550).
- Colony high-water mark cannot trail live `B-<n>` ids (437-449).
- Pollination contracts (`assertApiaryContracts`, 553-657): unique ids, closed status, settled amount equals the booking-share or delivery formula, accepted contracts carry no settlement data, accepted contracts name live colonies, and two accepted contracts cannot overlap the same colony in one season.

Gaps (`F-05`):

- `assertPredationState` (210-276) checks `event.head < 0`, `event.day` 1..365, `control.conditionPct` 0..100, `beddingConditionPct` 0..100 and `pestCount >= 0` with comparison-only tests: `NaN` passes every one, and `event.yearIndex`/`head` integrality are not checked.
- `assertPoultryState` (279-326) checks `incubatorCapacityEggs < 1`, batch counters `< 0`, `hatched > eggsSet` and photoperiod 8..18: `NaN` passes, and counters are not required to be integers.
- `assertApiaryContracts` reads `contract.colonyIds.length` before proving it is an array (587) and does not bound `feeFactor` (623); a malformed non-array produces an unattributed `.length` `TypeError` rather than a `TypeError` naming the contract.

## Waste

Source: `src/farmbench/engine/state/invariants-waste.ts#assertWasteState` (7-55).

Enforced: collection day 1..365 and not in the future relative to the clock; a year without a day is rejected; spills must be an array with unique non-empty ids, non-empty material/unit, finite positive quantity, a real `fieldId` when present, `reportingThresholdStatus === 'unconfigured'`, and a clock-consistent `recordedAt` with `containedAt` not earlier. `isSpillClockValid` (58-79) reconstructs the clock from ticks and compares year/day/phase, matching the [[invariants#Invariants#Sensing, water, waste, manure|documented]] rule.

Residual (low): `lastCollectionDay` without a year is accepted, and a spill's `recordedAt`/`containedAt` may be in an earlier year without any ordering against other spills.

## Manure

Sources: `src/farmbench/engine/state/manure-invariants.ts#assertManureApplicationRecords` (27-125), `#assertManureManagementPlanState` (128-320), `#assertManureStorageMassConservation` (322-361); `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState` (1251-1355).

Enforced:

- Application records: unique ids, non-empty herd/species/field/profile, finite positive kg and acres, closed application method, provisional evidence, applied clock not ahead of the current clock and matching `clockAtTick`; nutrient identities `applied = yearOne - volatilized`, per-acre × acres = total within 1e-8, and `yearOne <= total` (27-124).
- MMP: initial filing date/ticks consistent with the clock, fee flags, annual-update years after the initial filing, covered years bounded by the filing year and the clock, unique facility/application references, applications covered by the filing's years and not filed before the application tick, exactly one initial filing matching `initialFiledAt`, and the latest annual year matching the last paid fee (128-320). Filings must retain records for exactly `MMP_RECORD_RETENTION_YEARS` (220-223), matching [[environmental-systems#Environmental systems#Manure management]].
- Mass conservation: when a storage and `massLedger` seam exist, facility levels must equal `filled - applied - hauled - windrowFeed - clampLoss` within 1 kg, and windrow feedstock must not exceed the ledger feed (322-361). Collections are capped by year.

Gaps (`F-05`): `assertManureStorageState` checks `capacityKg < 1`, `levelKg` 0..capacity, `conditionPct` 0..100, windrow temperature 0..100, haul kg/loads positive and cost/revenue non-negative with comparison-only tests; `NaN` passes each. Without a `massLedger` the conservation check returns early, so a `NaN` level is not caught at all. `storage.facilities[].levelKg` also has no independent integer/rounding rule even though hauls and compost are documented as whole kilograms.

## Sensing, marketing and water

Source: `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState` (70-81).

Enforced, with finite-aware helpers throughout:

- Sensors (84-112): bounded, unique, closed kind, valid dates, coverage finite, accuracy/drift 0..1, boolean active.
- Scouting history and field crop quality (115-161): globally unique observation ids, unit-interval pressures, closed source, bounded note, quality bands.
- Inventory storage quality (164-211): curing days, storability/loss/sugar/tare 0..1, closed clamp/handling classes, flower-quality bounds, holding temperature -30..50 °C and RH 0..100, stored date pair.
- Strip trials (214-267): bounded, unique, real field, closed status, positive acres, complete-date consistency and a result required when complete.
- Marketing plan (270-307): bounded targets, unique crops, safe-integer target price, 0..100 planned share.
- Forecasts (310-352): horizon 1..3650, finite value, all resolution fields together.
- Water (355-428): unique rights with `usedMl <= annualLimitMl + 1e-9`, positive well capacity, `pumpingLevelM >= staticLevelM`, condition 0..100, bounded irrigation events naming a real field, and a valid last-irrigation date. This is the structural counterpart of [[land-water#Water rights]].
- Land auctions/renegotiations (431-532): bounded, unique, closed statuses, date ordering, safe-integer bids and rents, real lease references.
- Dairy sensing (535-576) and info-network advice reads (579-613).

No reference-integrity gap found in this family.
