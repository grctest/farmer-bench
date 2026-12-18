# Findings and fixes

Ranked **Critical / High / Medium / Low**. No Critical finding was proven in this source-only
pass. Each finding names the exact file/symbol fix and a paired positive and negative regression
scenario. All findings are `source-verified` unless marked otherwise.

---

## High

### F-05-03 (H) Milk price authority conflict: catalog 42 c/lb vs calibrated Class III base

**Where**: `src/farmbench/catalog/data/products/livestock.json` (`milk`, `amount_cents: 42`,
unit `lb`, note "$19/cwt anchor ~42c/lb"); `src/farmbench/engine/dairy-operations.ts`
`MILK_CLASS_III_BASE_CENTS_PER_CWT`, `milkSettlementMultiplier`, `milkComponentPricing`;
`src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DAIRY.classIiiBaseCentsPerCwt`
(1,750–1,950 c/cwt); sale base at
`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
(`quotedBaseCentsPerUnit = livestockProductBaseQuoteCents(product)`).

**Problem**: a cwt is 100 lb, so 42 c/lb is $42/cwt, not the $19/cwt the catalog note claims.
The calibrated Class III base (midpoint $18.50/cwt) is never a price: it is only the denominator
for fat/protein/SCC adjustments applied to the 42 c/lb catalog quote. Milk revenue is therefore
≈2.2× the calibrated base before any multiplier.

**Fix**: pick one authority. Either
(a) set `milk.base_price.amount_cents` to `CALIBRATED_DAIRY.classIiiBaseCentsPerCwt.min/100`
(17.5 c/lb) or midpoint 18.5 c/lb and correct the provenance note, or
(b) make `sellLivestockProduct` price milk from
`MILK_CLASS_III_BASE_CENTS_PER_CWT / 100` × the component/SCC multiplier and treat the catalog
row as display-only. Add a `lat.md` note to whichever module owns the choice.

**Positive regression**: a 3.5% fat / 3.0% protein / 100k SCC milk lot settles at between
0.7× and 1.25× the calibrated Class III midpoint, and the catalog quote equals the same base
within 1 cent.
**Negative regression**: a caller-supplied `price`, `premium` or `sccOverride` never changes
settlement; a lot at 3.8/3.1/80k settles above one at 3.4/2.9/450k.

### F-08-01 (H, = COW-01) No cattle-only fixed-seed margin; committed mixed reference unprofitable

**Where**: `docs/reference/scripted-year-baseline.json`,
`src/farmbench/runner/scripted.ts#runScriptedFarmYear`, `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS`,
`src/farmbench/runner/scenario-library.ts#SCENARIOS`.

**Problem**: the only committed reference year is a mixed scripted farm, unprofitable on all
three published seeds (−23,045,970 / −27,508,202 / −16,597,981 cents,
`lat.md/validity-evidence.md#Baselines`). There is no dairy-only or beef-only script, scenario or
driver band, so neither technical completion nor economics of the cattle-only persona is
established. `DRIVER_BANDS` are explicitly `provisional-interim`.

**Fix**: add a `cattle_only` scripted driver (buy 6–40 dairy or beef, mix TMR, milk or grow,
sell milk/culls) in `src/farmbench/runner/scripted.ts` with a `DRIVER_BANDS` entry and a scenario
in `scenario-library.ts`; commit its reference artifact through the sanctioned script.
**Positive regression**: the driver runs 365 days to a terminal state and its band holds on
three seeds.
**Negative regression**: removing the milking parlor from the driver must not silently pass
(it must record the `PREREQUISITE` rejection and stay out of band).

### F-06-02 (H, = COW-04 half) Synthetic-NMP threshold enforcement disabled

**Where**: `src/farmbench/engine/manure-management.ts#SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT`
(`'disabled'`), `#syntheticNmpThresholdEnforcementStatus`.

**Problem**: synthetic nitrogen applications can never trigger the NMP threshold, so the agent
faces no plan consequence for synthetic N. The readout discloses the disabled state, which is
the resolved half; enforcement itself is open.

**Fix**: when a synthetic-N threshold policy is decided, add a persisted animal-unit-equivalent
for synthetic N and feed it into `mmpApplicable`/`manureManagementStatus`; otherwise keep the
disclosure prominent in `get_mmp_status`.

**Positive regression**: with enforcement enabled, a farm applying above-threshold synthetic N
reports `mmpRequired: true` and the fee quote.
**Negative regression**: below the threshold the status stays `safo_exempt` and no fee posts.

---

## Medium

### F-05-01 (M) `get_herd_status` dairy `dumpShare` contradicts the settlement share

**Where**: `src/farmbench/tools/registry/foundation.ts#herdStatus` (dairy block:
`(herd.tankTempC ?? 3) > 3 || cooler?.working === false ? 1 : 0`);
`src/farmbench/engine/dairy-operations.ts#tankDumpShare`, `#bulkTankObservation`,
`#milkOutletBlock`.

**Problem**: at 3.5 °C or 4 °C the observation reports a 100% dump while the settlement gate
reports 0%; a non-working cooler at 3 °C likewise reads 100% while the gate reads 0%.

**Fix**: use `dumpShare: tankDumpShare(herd.tankTempC ?? TANK_TEMP_TARGET_C)` and publish
`coolerWorking` separately as a reason/enabling hint (`manage_dairy service_cooler`).
**Positive regression**: for tank temps 3, 4, 6.5 and 9, the observation equals `tankDumpShare`.
**Negative regression**: a warm tank (10 °C) still reports 1 and the sale path still refuses.

### F-05-02 (M) `calvingDate` does not roll into the next crop year

**Where**: `src/farmbench/tools/registry/foundation.ts#herdStatus` (`calvingDate:
state.clock.day + Math.max(0, gestationDays - herd.breeding.daysBred)`).

**Problem**: a due date past day 365 is reported as e.g. day 420 with no year index; the agent
cannot schedule across the year boundary. `calvingDue` (scheduled parturition) is correct but
may be absent.

**Fix**: compute the absolute day and project with
`src/farmbench/core/calendar.ts#calendarDateFromRunDay` (as
`get_advanced_reproduction_status` does), returning `{ yearIndex, day }`.
**Positive regression**: a cow bred on day 300 with 283-day gestation reports next year, day
~218.
**Negative regression**: an open herd reports `calvingDate: null`.

### F-05-04 (M) Dry-off silently discards uncollected product units

**Where**: `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#dryOffLivestock`
(`lactationDay: 305`, `productUnits: 0`).

**Problem**: uncollected milk in the herd bucket is zeroed with no dump notice and no ledger
loss; the lactation clock jumps to 305 while the engine's dry-off day is 245
(`DAIRY_DRY_OFF_LACTATION_DAY`).

**Fix**: set `lactationDay: DAIRY_DRY_OFF_LACTATION_DAY` and either refuse dry-off while
`productUnits > 0` (pointing at `collect`) or post the dump loss through
`dumpedMilkLossCents` with a notice, as the Night dump does.
**Positive regression**: dry-off with 100 lb of milk posts the dump loss exactly once.
**Negative regression**: retrying dry-off is idempotent and posts nothing.

### F-03-01 (M) Dispatched actions missing from the advertised enum

**Where**: `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`
and the `manage_livestock` description in
`src/farmbench/tools/livestock/livestock.ts`; handlers
`registry-livestock-followups.ts#cullAdviceFollowup` (`cull_advice`) and
`registry-livestock-depth.ts` (`age_class` at line 199).

**Problem**: both actions dispatch but are not advertised, so a provider reading the schema
cannot discover them.

**Fix**: add `cull_advice` and `age_class` to `MANAGE_LIVESTOCK_ACTIONS` and the description.
**Positive regression**: the provider-visible action list contains every key of the three
handler tables.
**Negative regression**: an unknown action still returns `VALIDATION_ERROR` with `{ action }`.

### F-06-01 (M) MMP threshold and winter ban unreachable for the cattle-only persona

**Where**: `src/farmbench/engine/manure-management.ts#MMP_ANIMAL_UNIT_THRESHOLD` (500),
`#mmpApplicable`, `#STARTING_FACILITIES_BY_CONFIG` (swine finisher, 1,000 head × 0.4 AU);
`src/farmbench/engine/housing-grazing.ts#AU_PER_HEAD_BY_SPECIES` (dairy 1.0, feedlot 0.6);
`src/farmbench/engine/manure-application.ts#manureWinterSpreadAssessment` (>500 AU liquid CFO).

**Problem**: with caps 40 dairy + 40 beef + 60 feedlot the cattle operation is ≤ ~116 AU; the
standard opening's 400-AU swine facility dominates and is still below 500. `mmpRequired` stays
false and the winter ban returns `applicable:false` for the persona regardless of weather.

**Fix**: decide the persona's intended facility basis: either add a cattle-scoped opening
configuration (no swine facility) and scale the threshold decision from the cattle herd, or
document that MMP is out of scope for this persona and remove it from the stage trace. Do not
silently leave a non-cattle facility as the AU authority.
**Positive regression**: a constructed cattle operation at 600 AU reports `mmp_required` with
the published fee.
**Negative regression**: a 40-dairy-cow farm reports `safo_exempt` and applies manure without an
MMP duty.

### F-07-01 (M) Product sale has no visible replay key

**Where**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
(final `postLedgerEntry`).

**Problem**: unlike the processor path (scheduled id) and other once-keyed settlements, the milk
product sale posting has no once-key; a transport-level replay against the pre-call state could
double-post.

**Fix**: derive a once-key from `(productId, consumed lot ids, quantity, clock ordinal)` and use
`src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry`.
**Positive regression**: invoking the same sale twice against the original state posts once and
the second call is refused.
**Negative regression**: a genuine second sale of a new lot still posts.

### F-04-02 (M) Failed vaccine cold chain names no repair tool

**Where**: `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` (vaccine branch),
`src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy`,
`src/farmbench/engine/herd-work.ts#advanceHerdWorkNight`.

**Problem**: a failed roll leaves zero coverage and returns `vaccineEffective:false`, but the
result does not name the power/fridge repair path; `get_herd_status` shows `fridge` excursions
without an enabling tool.

**Fix**: add `enablingTool` (e.g. `repair_infrastructure_asset` for power or the herd-work
fridge action) to the vaccine result and the fridge alert when `excursions > 0`.
**Positive regression**: with 10 excursions, vaccination reports efficacy 0 and the enabling
tool.
**Negative regression**: with a powered farm and no excursions, efficacy is 1 and no warning
appears.

### F-02-01 (M) Caller-seeded lactation/breeding state on purchase

**Where**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` and
`#purchaseLactationDay`; schema in `src/farmbench/tools/livestock/livestock.ts`.

**Problem**: `lactating`, `lactationDay` and `daysBred` are caller inputs that become real herd
state at the same catalog price, so an agent can buy a cow at a chosen lactation stage or a bred cow.

**Fix**: bound or derive them from the purchase contract (catalog fields) and echo caller values
as `ignoredArgs`, as `ageDays`/`adult` already are.
**Positive regression**: a caller `lactationDay: 250` is echoed as ignored and the herd starts at
the catalog default.
**Negative regression**: a caller asking for a dry cow still gets the documented default and the
same price.

---

## Low

### F-03-02 (L) `nextDueDay` modulo loses the year

**Where**: `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`
(`Math.min(365, (lastOrdinal + intervalDays) % 365) || 365`).

**Fix**: return the absolute day projected through `calendarDateFromRunDay`.
**Positive regression**: a last-done day 360 with a 60-day interval reports next year, day 55.
**Negative regression**: day 0 still maps to a valid 1..365 day.

### F-04-01 (L) Health status silently defaults to the first herd

**Where**: `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` (`get_herd_health_status`).

**Fix**: include `defaulted: true` in the data when no `herdId` was supplied.
**Positive regression**: omitting `herdId` returns the first herd with `defaulted: true`.
**Negative regression**: supplying an id returns that herd with no flag.

### F-05-05 (L) Collect and tick use different peak-yield sources

**Where**: `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`
(`calibratedPeakYieldKg()`) vs `src/farmbench/engine/livestock-tick.ts:1598`
(`dairyPeakYieldKgForHerd`).

**Fix**: use `dairyPeakYieldKgForHerd` on both sides.
**Positive regression**: a genetics-adjusted herd returns the same peak in collect and tick.
**Negative regression**: an empty genetics ledger equals the calibrated midpoint.

### F-06-03 (L) Setback breach is priced only after the application

**Where**: `src/farmbench/tools/registry/manure.ts#manureToolEntries` → `manureSetbackCheck`.

**Fix**: return the projected `setbackBreach`/`efficacyFactor` in a dry-run preview before
writing, keeping the deliberate "free will with fines" policy.
**Positive regression**: a 10 m watercourse distance previews `efficacyFactor: 0.5`.
**Negative regression**: a compliant distance previews 1.0 and no violation.

### F-07-02 (L) Requested head silently capped

**Where**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
(`Math.min(requestedHead, quantity)`).

**Fix**: echo the cap in `ignoredHeadArgs` whenever it binds.
**Positive regression**: asking for 10 head when 3 units are held reports the cap.
**Negative regression**: asking for 2 of 3 removes 2 with no cap note.
