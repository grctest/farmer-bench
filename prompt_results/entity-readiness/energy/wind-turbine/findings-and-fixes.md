# Wind turbine site — findings and fixes

Source-verified unless noted. No runtime confirmation. Findings EN-WIN-01, -02, -03, -07, -09, -10 are genuinely shared with solar because they live in the same engine symbols; per-entity wind evidence is given.

---

## EN-WIN-01

**Title:** Export settlement gates on `powerAvailable`, not a live grid.

**Severity:** High.

**Location:** `src/farmbench/engine/power-system.ts#settlePowerExport` (line 624); `#powerAvailable` (215-224).

**Prompt/code claims:** "a grid-down meter must not mint export cash"; the comment says an export needs a live grid.

**Actual source:** `powerAvailable` is true during an outage when an automatic-transfer generator with fuel covers the automation load, so a wind-sourced meter balance can settle while `gridUp === false`. Committed test F-03 uses `generatorKw: 0` and misses this case.

**Why it matters:** Pays cash for a physically impossible grid export; violates an explicit gate.

**Fix:** Return `GRID_DOWN` when `power.gridUp === false`, independent of generator state.

**Positive regression:** `{gridUp:false, generatorKw:20, generatorFuelL:100, autoTransfer:true}`, meter 1000 → `GRID_DOWN`, no post.

**Negative regression:** `gridUp:true` → 8,000¢ posted once, meter zeroed, second call `NO_POWER_EXPORT`.

---

## EN-WIN-02

**Title:** Contracted floor is non-monotonic in generation.

**Severity:** Medium.

**Location:** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (822-828).

**Prompt/code claims:** A 40% contracted floor protects a weak resource year.

**Actual source:** `contractedShare` defaults to 1 at zero generation (floor = 0.4 × annualRevenue) but is ≈0.5 for any positive generation (floor ≈ 0.2 × annualRevenue); 1 kWh rounds export to 1 and leaves a zero floor. A dead site can out-earn a barely-working one.

**Why it matters:** Inverted economic signal at the failure boundary.

**Fix:** Make the floor generation-independent, e.g. `round(annualRevenue × 0.4 × (1 − ENERGY_GRID_EXPORT_SHARE))`, or floor `contractedShare` at `1 − ENERGY_GRID_EXPORT_SHARE`.

**Positive regression:** Revenue is non-decreasing across condition factors 0, 0.001, 0.01, 1.

**Negative regression:** A strong wind year still earns `contractedKwh × 8` above the floor.

---

## EN-WIN-03

**Title:** Conversion does not refuse a field with a perennial block, pond or other enterprise use.

**Severity:** Medium.

**Location:** `#convertFieldToEnergy` (583-592).

**Prompt/code claims:** Converted field's crop NAV removed without double counting.

**Actual source:** Only `cropStand` and `energyUse` are checked; `perennialBlock`, fish pond and `enterpriseUse` are not.

**Why it matters:** Two NAV-bearing enterprises on one field; overstated NAV.

**Fix:** Reject `FIELD_OCCUPIED` when those seams are present.

**Positive regression:** Field with a perennial block → specific rejection, state unchanged.

**Negative regression:** Empty field still converts.

---

## EN-WIN-04

**Title:** WI-02: wind regime multipliers are applied indirectly and the applied regime multiplier is not disclosed.

**Severity:** Medium.

**Location:** `src/farmbench/engine/weather.ts#applyClimateRegime` (1327/1335/1343/1350), `#REGIME_SOLAR_WIND` (2035-2038), `src/farmbench/tools/registry/operations.ts#get_power_status`.

**Prompt/code claims:** Regime multipliers should observably change wind generation.

**Actual source:** The multipliers are applied to `windMs` inside `weatherForRunDay`; settlement averages those wind speeds and persists `lastSettledWindMultiplier`, but no status tool reports the regime contribution or the pre-settlement expected multiplier. `get_enterprise_status` shows today's `windMs` and the post-settlement resource multiplier only.

**Why it matters:** The agent cannot see why generation changed until after settling; this is the documented WI-02 caveat.

**Fix:** Publish the resolved regime and its `windMultiplier` (and the season mean) in `get_enterprise_status.energyWeather` or `get_power_status`.

**Positive regression:** Status before settlement shows regime kind and applied wind multiplier.

**Negative regression:** After settlement, `lastSettledWindMultiplier` still equals the clamp of the computed resource multiplier.

---

## EN-WIN-05

**Title:** Settlement and export are manual-only with no deadline alert.

**Severity:** Medium.

**Location:** `#settleEnergyContracts` has no caller outside `diversification.ts`; no energy alert in `observe-alerts.ts`.

**Prompt/code claims:** A 365-day operational loop; the prompt exists to surface a standing claim that never settles.

**Actual source:** Only agent calls settle; no Night/system caller and no unsettled-contract or pending-export alert.

**Why it matters:** A converted wind site can earn nothing for a whole season silently.

**Fix:** Add a year-end Night settlement or a deadline alert naming `settle_energy_contracts`/`settle_power_export`.

**Positive regression:** Unsettled site → alert with enabling tool.

**Negative regression:** Settled site → no alert.

---

## EN-WIN-06

**Title:** `navDeltaCents` does not equal the NAV change.

**Severity:** Low.

**Location:** `#energyNavDeltaCentsPerAcre` (384-400), used at line 710 and in status (diversification.ts 460).

**Prompt/code claims:** Capacity factor and decommission reach NAV once.

**Actual source:** The helper counts one year of revenue as an asset. 1 acre wind: helper −540,000¢ vs `computeNav` change −700,000¢.

**Why it matters:** Misleads investment decisions. Same class as SO-02.

**Fix:** Compute from the structure basis and payable, or remove the field.

**Positive regression:** Helper equals `computeNav(after) − computeNav(before)`.

**Negative regression:** Condition damage lowers both consistently.

---

## EN-WIN-07

**Title:** Export meter fields are not validated by invariants.

**Severity:** Low.

**Location:** `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState` (350-363).

**Prompt/code claims:** Invariants survive the tick and year boundary.

**Actual source:** Only outage days, generator kW and fuel are checked; meter kWh/totals/sequences are not.

**Why it matters:** A corrupted meter or sequence could re-open a paid balance.

**Fix:** Require non-negative safe integers and `lastExportSequence <= exportCreditSequence`.

**Positive regression:** `exportMeterKwh: -1` is rejected.

**Negative regression:** A normal settled state passes.

---

## EN-WIN-08

**Title:** Always-on `energyExport` observation slice and misrouted digester-only opportunity.

**Severity:** Low.

**Location:** `src/farmbench/engine/observe-views.ts` (1268); `profit-opportunities.ts` (636-641, 941-945).

**Prompt/code claims:** Observations should show relevant state and the correct next tool.

**Actual source:** `digesterNavDeltaCents()` is constant 200,000, so the slice always appears; a digester-only farm is pointed at `settle_energy_contracts`.

**Why it matters:** Agent friction; the advertised tool returns `NO_ENERGY_SITES`/`NO_POWER_EXPORT`.

**Fix:** Gate on real state; route a digester-only case to `settle_biogas_revenue`.

**Positive regression:** Empty farm → no slice.

**Negative regression:** Metered farm → slice with the correct quote.

---

## EN-WIN-09

**Title:** Energy divestiture realizes no resale proceeds while NAV carries them.

**Severity:** Medium.

**Location:** `src/farmbench/tools/registry/diversification.ts#retire_enterprise` (energy 699-771; digester 773-865).

**Prompt/code claims:** NAV carries 60% resale; retirement disposes of the enterprise.

**Actual source:** Energy branch posts no proceeds; digester branch posts `diversifiedDisposalProceedsCents`.

**Why it matters:** The resale asset is unrecoverable; divestment destroys value.

**Fix:** Post `diversifiedDisposalProceedsCents` for each site as the digester branch does.

**Positive regression:** Full-condition retirement credits 60% of capital.

**Negative regression:** Zero-condition site credits nothing; payable discharged once.

---

## EN-WIN-10

**Title:** Staged conversion occupies the whole field.

**Severity:** Medium.

**Location:** `#convertFieldToEnergy` (660-668) vs `#energyConversionQuote` (186-190).

**Prompt/code claims:** `acres` supports staging (`data.staged`).

**Actual source:** `energyUse` is field-wide with no acreage, so all acres stop cropping while only staged acres earn.

**Why it matters:** Hidden loss of productive acreage.

**Fix:** Represent energy use per zone/acreage, or refuse partial conversion.

**Positive regression:** Partial conversion leaves the rest plantable (or is refused).

**Negative regression:** Full-field conversion unchanged.
