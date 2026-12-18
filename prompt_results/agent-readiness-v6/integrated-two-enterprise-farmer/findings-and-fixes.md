# Findings and fixes

**Audit header:** seed `1` (designated) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · persona: beef cow-calf + alfalfa/cover forage · source-only, runtime **not re-probed**.

Severity scale: **Critical** core-loop blocker / state corruption / harness crash / money mint;
**High** advertised capability dead, materially misleading, economically exploitable, or major
compliance gap; **Medium** partial mechanic / hidden state / material agent friction; **Low**
localized schema/document/helper drift.

No finding below was observed at runtime. Each is derived from current source and is labelled
accordingly; a fix is not applied (the audit must not modify source).

---

## F-01 (High) - `grazeCoverCrop` mixes per-head totals with per-hectare units

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/intercropping.ts#grazeCoverCrop` (the block computing
  `consumedKgHa`, `manureKgHa`, the `soil:` write, and `feedReserveKg`/`manureKg`).
- **Stage:** 3 (partner work) / 4 (return flow).

**Mechanism.** `MANURE_KG_PER_HEAD_DAY * herd.head * days * fraction` is a *total* kilogram amount,
but it is named `manureKgHa` and consumed in two different unit systems:

```ts
soil: applyNutrients(field.soil, {          // expects kg/ha
  nitrogenKgHa: Math.round(manureKgHa * 0.02 * 100) / 100,
}),
...
manureKg: (herd.manureKg ?? 0) + manureKgHa * areaHa,   // area-scaled total
```

With one beef cow for one day on the canonical 40-acre field (`areaHa = 16.19`):

- herd manure credited: `12 × 16.19 ≈ 194 kg` instead of 12 kg;
- soil N applied: `0.24 kg/ha` instead of `12 × 0.02 / 16.19 ≈ 0.0148 kg/ha`.

The 194 kg is later spread through `apply_manure` for free N/P/K (25 kg/head/day of the same
field's biomass is the only physical input). On a one-hectare field the formulas agree, which
proves the result is field-area dependent. The feed-reserve credit (`consumedKgHa * areaHa`) equals
the standing biomass actually removed, so the feed side is coherent; the nutrient side is not.

**Why High.** It mints nutrients from a caller-controlled tool on the canonical opening field, and
the invariant hub cannot see it because every value remains finite and non-negative.

**Fix.** In `grazeCoverCrop`:

1. compute `const requestedTotalKg = FORAGE_KG_PER_HEAD_DAY * herd.head * days;` and
   `const consumedTotalKg = Math.min((available - MIN_COVER_FORAGE_KG_HA) * areaHa, requestedTotalKg);`
2. derive `consumedKgHa = areaHa > 0 ? consumedTotalKg / areaHa : 0` for the paddock read;
3. derive `forageIntakeFraction = requestedTotalKg > 0 ? Math.min(1, consumedTotalKg / requestedTotalKg) : 0`;
4. compute `const manureTotalKg = MANURE_KG_PER_HEAD_DAY * herd.head * days * forageIntakeFraction;`
5. write `nitrogenKgHa: manureTotalKg * 0.02 / areaHa` and `manureKg: (herd.manureKg ?? 0) + manureTotalKg`;
6. price labour from `consumedTotalKg` (not `consumedKgHa`).

**Positive regression.** 40-acre field, one beef cow, one day, standing biomass 2,000 kg/ha:
`herd.manureKg` rises by exactly 12 (± intake fraction), soil N rises by `0.24 / 16.19` kg/ha, and
the feed reserve rises by the biomass actually removed. On a 1-acre field the same call must produce
the same *totals* (area-invariance).
**Negative regression.** Zero head or zero available biomass is refused with no state change; a
second graze inside `PADDOCK_REST_DAYS_REQUIRED` is refused; grazing a field with no cover stand
returns `PRECONDITION_FAILED` naming `plant_intercrop`.

---

## F-02 (Medium) - compost nitrogen credited twice and independent of applied mass

- **Evidence class:** source-verified.
- **Location:**
  - `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` (calls `applySoilAmendment(...)`
    and then `calculateManureNutrients({ speciesId: windrow.feedstockSpeciesId, manureKg: max(1, windrow.finishedKg), ... })`);
  - `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES.compost` (`nitrogenCreditKgHa: 18`);
  - `src/farmbench/engine/crop-nutrients.ts#amendmentNitrogenCreditPerTick`;
  - `src/farmbench/engine/agronomy.ts` (amendment credit added to the soil every tick).
- **Stage:** 4 (return flow).

**Mechanism.** One cured windrow application creates an `AmendmentRecord` for `compost`
(18 kg/ha of slow-release N amortised over `persistenceDays × 4` ticks) **and** immediately adds
first-year manure N for the same `finishedKg`. The two schedules are never reconciled, and
`amendmentNitrogenCreditPerTick` reads only `AMENDMENT_PROFILES[record.amendmentId]` - not the mass
applied, the field size, or the manure-path N. A tiny windrow on a large field therefore earns the
full 18 kg/ha. The same call also charges the commercial compost price (4,200 c/ac) for compost
that was made on the farm.

**Why Medium.** It is a nutrient credit duplication rather than an unbounded mint, and the cash
charge partly offsets it; but it makes nutrient records and soil truth disagree.

**Fix.** Add an option to `applySoilAmendment` (e.g. `suppressNitrogenCredit: true`) persisted on
the record, and have `amendmentNitrogenCreditPerTick` skip it; or scale the amendment credit by
`finishedKg` and the windrow's documented N, subtracting the first-year manure N. `applyFinishedCompost`
should pass that option, and the compost application price should be an application cost rather
than the full commercial product price.

**Positive regression.** Apply one cured windrow to a field: the sum over 365 days of the
per-tick amendment N plus the first-year manure N equals the windrow's published N once, and the
credit scales with `finishedKg`.
**Negative regression.** A commercial `apply_soil_amendment` purchase of compost still books its
full catalog credit; biochar/mycorrhiza credits are unchanged.

---

## F-03 (Medium) - winter feed budget does not bind to actual herd consumption (F19-02)

- **Evidence class:** source-verified (still open as the prompt notes).
- **Location:**
  - `src/farmbench/engine/forage.ts#winterStoredForageDemand` (calls
    `dailyWinterStoredForageRationKgPerHead(herd.speciesId)`);
  - `src/farmbench/engine/forage.ts#forageBudgetClosure` and `#forageAlerts`;
  - `src/farmbench/engine/forage.ts#forageCoverDays` (uses `dailyForageAllowanceKgPerHead` for every herd);
  - contrast: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (uses
    `winterRationForHousing` with real housing/day/temperature and consumes through `topUpWinterReserve`).
- **Stage:** 2 (shared input) / 7.

**Mechanism.** `dailyWinterStoredForageRationKgPerHead` is a fixed read at
`housing: 'range'`, `cropYearDay: 350`, `tMinC: -2`. The budget therefore ignores the herd's
persisted ration (`feedLot.components`), its housing, the current day's winter-active gate, local
weather, existing `feedReserveKg`, and pasture intake. It applies winter demand in July, and a herd
with a silage-only ration is still scored against hay. `forageCoverDays` has a second issue:
`dailyForageAllowanceKgPerHead` returns a 0.1 kg/head/day fallback for species with no stored-forage
ration (layers, broilers, swine), so non-forage herds dilute the cover reading.

**Why Medium.** The agent-facing "winter feed cover" read can be wrong in both directions, and it
drives F-04's automatic purchase.

**Fix.** Extract the demand actually used by `advanceHerdForTick` into one shared helper
(`winterStoredForageDemandForHerd(herd, clock, tMinC)`), gate the budget on `winterActive`, subtract
`feedReserveKg` and pasture intake, and count only species with a positive hay/silage ration in
`forageCoverDays`. Reuse `winterRationForHousing` so budget and consumption cannot diverge.

**Positive regression.** A herd whose persisted ration is silage-only must not be reported short of
hay; a herd in the growing season must generate no winter-cover alert; changing the herd's housing
from range to confined changes the demand by the same amount the tick consumes.
**Negative regression.** A herd with no stored forage and no budget still raises no budget alert; a
real winter shortfall still raises `forage:cover`.

---

## F-04 (Medium) - Night auto-purchase of emergency feed has no cash gate and uses nominal value

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/forage.ts#applyForageBudgetClosure` (called from
  `#advanceForageNight`; reached on the Night path through
  `src/farmbench/engine/labor-system.ts`), plus `#setForageBudget` (caller-set target).
- **Stage:** 2.

**Mechanism.** When a budget exists and `forageBudgetClosure` reports a shortfall, the Night pass
posts `inventory` debit / `cash` credit for `emergencyFeedKg × NOMINAL_FEED_VALUE_CENTS_PER_KG`
(30 c/kg) and appends the lots. There is **no cash or credit check**, no cap on the target beyond a
safe-integer bound, and the price is above the catalog hay quote (18 c/kg in `baleForage`). A
caller-set `targetHeadDays` is therefore an unbounded spending commitment: an agent can set a large
budget and be driven deep into negative cash and bankruptcy at the next Night, with only a notice
after the fact.

**Why Medium.** It is self-inflicted rather than a mint (cash converts to inventory at equal
value), but it is a hidden economic cliff driven by a planning argument.

**Fix.** In `applyForageBudgetClosure`: price the purchase from the catalog hay/silage quotes (or
refuse when no quote), cap the purchased kilograms at what available cash (plus explicit operating-
line headroom) can pay for, and when the cap binds emit a `FORAGE_FEED_COVER_SHORTFALL` notice
naming `manage_forage` without posting an unpayable ledger entry. Do not auto-purchase at all when
the budget was set in a prior year without re-confirmation.

**Positive regression.** Cash 0 + a huge budget → no ledger purchase and an actionable notice.
Cash 1,000 c + a deficit priced at 5,000 c → at most 1,000 c is spent (or nothing) and the
shortfall is disclosed.
**Negative regression.** No budget or no deficit → no posting (current behaviour preserved); a
fully funded deficit still buys the feed.

---

## F-05 (Low) - sold/consumed forage stays in the lot book until the Night pass

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/markets.ts` (`sell_forage` case, calls `sellSpotLot`
  but never touches the `ForageLotRecord`); `src/farmbench/engine/forage.ts#advanceForageNight`
  (the only reconciler); `#baleForage` (`occupiedKgFor` reads `lot.quantityKg`); `#forageAlerts`.
- **Stage:** 6.

**Mechanism.** `sellSpotLot` consumes the inventory row. The provenance record keeps its
`quantityKg` and `depleted: false` until the next Night, so intraday bale capacity, the 24-lot cap
and combustion alerts still count a lot that no longer exists. `assertForageState` intentionally
tolerates this, so it is a lag, not corruption.

**Fix.** Add a shared `retireForageInventory(state, inventoryLotId, kg)` and call it from
`sell_forage` (and from any inventory consumer such as winter top-up) so `ForageLotRecord.quantityKg`
and `depleted` follow the inventory row immediately.

**Positive regression.** Sell an entire hay lot, then bale into the same storage the same day: the
bale succeeds at full capacity and no combustion alert names the sold lot.
**Negative regression.** A partially sold lot keeps its remaining quantity, still spoils, and still
carries combustion risk.

---

## F-06 (Medium) - a forage cut adds hay inventory NAV without reducing the stand mark

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/forage.ts#beginForageCut` (writes the windrow record,
  `field.lastForageCutYearIndex/Day` and, for pasture, a reduced `forageKgHa`; it never touches
  `field.cropStand`), `#baleForage` (mints a valued `hay` inventory lot),
  `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` and
  `#perennialStandValueCents`, `src/farmbench/engine/scoring.ts#computeNav`.
- **Stage:** 2 / 7.

**Mechanism.** Alfalfa plants as a perennial stand: `crop-completion.ts` sets
`perennial = crop.gdd.basis === 'per_cut' && !isFlower`, giving `standLifeYears: 4` and a
non-zero establishment cost. A mow/bale leaves GDD, cumulative quality and the stand's valuation
terms untouched while `baleForage` adds a `hay` lot worth `quantityKg × valueCentsPerKg`. At scoring,
the perennial bucket still values the untouched stand (`perennialStandValueCents`), so the same
season's growth is counted twice - once as standing crop, once as baled inventory. The harvest guard
(`createHarvestWorkOrder`) prevents realizing cash twice, but it does not reduce NAV.

**Why Medium.** No cash is minted, but terminal NAV is the benchmark score, and any run that bales
and holds is overstated.

**Fix.** Persist a per-stand cut counter (or a `forageValueRemovedCents` offset) when a bale settles,
and have `growingCropValueCents`/`perennialStandValueCents` (or their `navCore` caller) subtract the
taken cut's share. Reuse the existing `lastForageCutYearIndex` stamp and the minted lot's book value
so the offset is exactly what entered inventory.

**Positive regression.** Bale one cut on the 40-acre alfalfa field and hold it to day 365:
`growing + inventory` before and after the bale differ by at most rounding - there is no step-up.
**Negative regression.** A blocked bale (no lot minted) leaves the stand mark unchanged; a normal
`harvest_field` still moves value from growing to inventory exactly once.

---

## Checked and cleared (not findings)

These were investigated as likely defects and are correctly guarded in current source:

- **Mow → harvest double count.** `registry-work-order-harvest.ts#createHarvestWorkOrder` refuses a
  harvest after a forage cut this crop-year, and `registry-work-orders.ts#createOperationWorkOrder`
  refuses a harvest while a non-terminal mow exists (and refuses mowing over a pending harvest).
- **Blocked bale leaves a charged no-op order.** `scheduler/index.ts#runScheduler` requeues the
  order and reverses costs after a `FORAGE_BALE_BLOCKED` notice.
- **Haul-sale double cash.** `haulManure` mints a `saleSettled` zero-book lot; `sellBulkLot` retires
  it with zero revenue and returns `ALREADY_SETTLED` on retry.
- **Honey withdrawal bypass.** `honeyTradeBlocked` is called by every honey outlet and the harvest
  stamps a hold tick; `apiarySaleBlocked` re-checks at sale time.
- **Pollination settlement (F19-01, historical).** `canonicalPollinationFactor` is called both at
  the flowering-stage tick and at harvest, and `effectiveHives` multiplies colony health by
  `placementFactor`; the prompt's note that F19-01 is fixed is consistent with current source
  (source-verified at the current symbol owners; runtime not re-probed).
- **Forage bales bypassing the livestock economy.** Bales mint ordinary `hay`/`silage` lots that the
  same `topUpWinterReserve` and `feedLivestock` paths consume.
