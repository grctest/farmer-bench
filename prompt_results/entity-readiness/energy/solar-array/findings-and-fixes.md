# Solar array — findings and fixes

Severity scale: Critical / High / Medium / Low (per prompt section 6). Every finding is source-verified unless marked otherwise. No finding was confirmed at runtime.

---

## EN-SOL-01

**Title:** Export settlement gates on `powerAvailable` instead of a live grid, so a generator lets a grid-down export pay cash.

**Severity:** High.

**Exact location:** `src/farmbench/engine/power-system.ts#settlePowerExport` (line 624, `if (!powerAvailable(state))`); `src/farmbench/engine/power-system.ts#powerAvailable` (lines 215-224).

**What the prompt/code claims:** The prompt requires "a grid-down meter must not mint export cash". The code comment at lines 622-623 says "An export needs a live grid: an outage leaves the meter balance intact".

**What current source actually does:** `powerAvailable` returns `true` when `gridUp` is false if an automatic-transfer generator has fuel and capacity for the installed automation load. Therefore `settlePowerExport` can post export cash while `gridUp === false`. The committed test `tests/unit/energy-fixes-export.test.ts` "F-03" uses `generatorKw: 0`, so it never exercises this case.

**Why it matters:** Grid export is physically impossible during an outage (anti-islanding); paying it anyway is an incorrect cash post against an explicit safety gate and can be repeated every time a new meter credit arrives during a long outage.

**Exact fix:** In `settlePowerExport`, gate on the grid itself: `if (state.extendedSystems?.power !== undefined && state.extendedSystems.power.gridUp === false)` return `GRID_DOWN`. Keep `powerAvailable` for automation load decisions elsewhere.

**Positive regression scenario:** With `power = {gridUp:false, generatorKw:20, generatorFuelL:100, autoTransfer:true}` and `exportMeterKwh = 1000`, `settlePowerExport` returns `GRID_DOWN`, cash and meter are unchanged.

**Negative regression scenario:** With `gridUp:true` and the same meter, it returns ok, posts 8,000¢, and zeroes the meter; a second call returns `NO_POWER_EXPORT`.

Re-verified: `power-system.ts:624` and `powerAvailable` 215-224 (source-verified). Same canonical issue as PE-01 and EN-WIN-01.

---

## EN-SOL-02

**Title:** Contracted-floor revenue is non-monotonic in generation.

**Severity:** Medium.

**Exact location:** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (lines 822-828, `contractedShare = kwhGenerated > 0 ? contractedKwh / kwhGenerated : 1`; `floorCents = round(annualRevenue × ENERGY_CONTRACTED_FLOOR_SHARE × contractedShare)`).

**What the prompt/code claims:** The 40% contracted floor should protect a weak resource year; the constant is documented as "share of annual contracted revenue paid even in a weak resource year" (lines 107-108).

**What current source actually does:** At zero generation the share defaults to 1 and the floor is `0.4 × annualRevenue`; at any small positive generation the share is ≈0.5 and the floor is ≈`0.2 × annualRevenue`; with exactly 1 kWh the export rounding leaves `contractedKwh = 0` and the floor is 0. A fully failed site can out-earn a barely-working one.

**Why it matters:** The economic signal is inverted at the failure boundary and the floor is not the published 40% guarantee in the normal case.

**Exact fix:** Compute the floor independently of realised generation, e.g. `floorCents = round(site.annualRevenueCents × ENERGY_CONTRACTED_FLOOR_SHARE × (1 - ENERGY_GRID_EXPORT_SHARE))`, or default `contractedShare` to `1 - ENERGY_GRID_EXPORT_SHARE` and floor it at that value. Add a monotonicity test.

**Positive regression scenario:** For condition factors 0, 0.001, 0.01 and 1, revenue is non-decreasing.

**Negative regression scenario:** A high-generation site still earns `contractedKwh × 8` above the floor, and the floor equals the intended 40% of contracted allocation.

Re-verified: `diversified-enterprises.ts:820-828` (source-verified). Zero generation gives `contractedShare = 1` and a 48,000¢ floor for 1 acre solar; 1 kWh gives export 1, contracted 0, share 0 and a 0¢ floor; 2 kWh gives a 24,000¢ floor.

---

## EN-SOL-03

**Title:** Conversion does not refuse fields occupied by a perennial block, fish pond or other enterprise use.

**Severity:** Medium.

**Exact location:** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (lines 583-592).

**What the prompt/code claims:** The field is converted from cropping; a converted field's crop NAV must be removed without double counting the structure.

**What current source actually does:** Only `field.cropStand` and `field.energyUse` are checked. `field.perennialBlock`, a fish pond (`POND-` structure) and `field.enterpriseUse` are ignored. Other builders such as `establishPerennialBlock` refuse `FIELD_OCCUPIED` for these.

**Why it matters:** The old asset's NAV remains while the energy structure is added, overstating NAV and leaving two enterprises on one field.

**Exact fix:** In `convertFieldToEnergy`, reject when `field.perennialBlock !== undefined`, `field.enterpriseUse !== undefined`, or a pond structure for the field exists, with `FIELD_OCCUPIED` (or a dedicated code) and an enabling tool.

**Positive regression scenario:** Converting a field with a perennial block returns a specific rejection and leaves state unchanged.

**Negative regression scenario:** Converting a truly empty field still succeeds and posts capital and liability.

Re-verified: `diversified-enterprises.ts:583-592` checks only `cropStand` and `energyUse` (source-verified); `field.perennialBlock` and `field.enterpriseUse` exist in `state/field-state.ts:228,242`, fish ponds reserve a field by `fieldId` (`animal-enterprises.ts` pond state), and `perennial-blocks.ts:353` / `transplants.ts:385` already refuse `FIELD_OCCUPIED`.

---

## EN-SOL-04

**Title:** Staged conversion takes the whole field out of cropping while only the staged acres earn.

**Severity:** Medium.

**Exact location:** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (lines 660-668) vs `#energyConversionQuote` (lines 186-190).

**What the prompt/code claims:** `acres` supports a staged conversion (`data.staged`, line 708).

**What current source actually does:** The site records `acres: convertedAcres`, but `field.energyUse` has no acreage and is written for the entire field, so the remaining acres can no longer be planted (all `energyUse` guards are field-wide).

**Why it matters:** An agent can pay less capital but lose the whole field's productive use, a hidden economic trap.

**Exact fix:** Either remove the `acres` staging option, or represent energy use per zone/acreage and adjust the occupancy guards, or require `acres === field.acres`.

**Positive regression scenario:** A 1-acre stage on a 40-acre field leaves 39 acres plantable (or the call is refused).

**Negative regression scenario:** A full-field conversion still behaves exactly as today.

Re-verified: quote clamps at `diversified-enterprises.ts:186-190`; the site stores `acres: convertedAcres` (`:649`) while `field.energyUse` is written for the whole field (`:660-668`) (source-verified).

---

## EN-SOL-05

**Title:** Reported `navDeltaCents` is not the NAV delta.

**Severity:** Low.

**Exact location:** `src/farmbench/engine/diversified-enterprises.ts#energyNavDeltaCentsPerAcre` (lines 384-400), used at line 710 and in `get_enterprise_status` (diversification.ts line 460).

**What the prompt/code claims:** The prompt asks whether the capacity factor reaches `computeNav` once and whether NAV is double counted.

**What current source actually does:** The helper returns `resale + annualRevenue − capital − decommission`. `computeNav` books the structure's resale basis minus condition write-down and subtracts the payable; it never books one year of revenue as an asset. For 1 acre solar the helper reports −330,000¢ while the real NAV change is −450,000¢.

**Why it matters:** The agent is shown a materially wrong investment delta. This is the same class as the documented SO-02 caveat.

**Exact fix:** Derive the figure from the same NAV inputs: `round(capital × DIVERSIFIED_RESALE_SHARE) − capital − round(capital × DIVERSIFIED_DECOMMISSION_SHARE)` (and label it as an opening NAV delta), or remove it from the tool data.

**Positive regression scenario:** `navDeltaCents` equals `computeNav(after) − computeNav(before)` for a conversion at full condition.

**Negative regression scenario:** A condition write-down lowers both the helper and `computeNav` by the same amount.

Re-verified: `energyNavDeltaCentsPerAcre` at `diversified-enterprises.ts:384-400` returns `resale + annualRevenue − capital − decommission` (source-verified). 1 acre solar: 540,000 + 120,000 − 900,000 − 90,000 = −330,000¢ versus a real NAV change of −450,000¢.

---

## EN-SOL-06

**Title:** Misleading energy-export observation and opportunity routing.

**Severity:** Low.

**Exact location:** `src/farmbench/engine/observe-views.ts` (line 1268, `digesterNavDeltaCents() > 0`); `src/farmbench/engine/profit-opportunities.ts` (lines 636-641, 941-945).

**What the prompt/code claims:** Observations should disclose state and the next enabling tool only when relevant.

**What current source actually does:** `digesterNavDeltaCents()` is the constant `1,000,000 + 1,200,000 − 2,000,000 = 200,000`, always > 0, so the `energyExport` slice is always emitted even with no digester and no meter. With no meter, the "sell_power_export" opportunity advertises `settle_energy_contracts`, which is wrong for a digester-only farm.

**Why it matters:** Agent friction: the tool it is pointed at returns `NO_ENERGY_SITES`/`NO_POWER_EXPORT`.

**Exact fix:** Gate the slice on real state (`exportMeterKwh > 0 || digesters.length > 0`); route a digester-only case to `settle_biogas_revenue`.

**Positive regression scenario:** An empty farm emits no `energyExport` slice.

**Negative regression scenario:** A farm with a meter still emits the slice with the correct quote.

Re-verified: `observe-views.ts:1267-1277` and the constant `digesterNavDeltaCents()` (`diversified-enterprises.ts:927-933` = 200,000) (source-verified); `profit-opportunities.ts:941-945` advertises `settle_energy_contracts` whenever the meter is empty. Same canonical issue as NEW-01 in power-export-meter and EN-WIN-08.

---

## EN-SOL-07

**Title:** Energy settlement and export are manual-only; a standing claim has no Night caller or deadline alert.

**Severity:** Medium.

**Exact location:** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (no caller outside the tool), `src/farmbench/tools/registry/diversification.ts`; absence in `src/farmbench/engine/observe-alerts.ts`.

**What the prompt/code claims:** The prompt exists to surface "a standing energy claim that never settles"; settlement should be a complete 365-day loop.

**What current source actually does:** Only the agent tool invokes settlement. No Night/system tick settles energy or exports, and `observe-alerts.ts` has power-outage alerts but no unsettled-contract or pending-export deadline. The claim persists silently.

**Why it matters:** An agent that converts a field and forgets to call settlement earns nothing for the season; there is no prompt.

**Exact fix:** Add a year-end Night settlement (or a named deadline alert with `enablingTool: settle_energy_contracts` / `settle_power_export`) for any site with `lastSettledYearIndex !== clock.yearIndex` or `exportMeterKwh > 0`.

**Positive regression scenario:** A converted, unsettled site raises a deadline alert naming `settle_energy_contracts`.

**Negative regression scenario:** A settled site raises no alert.

Re-verified: no caller of `settleEnergyContracts` outside `tools/registry/diversification.ts`; no energy-settlement or pending-export deadline in `observe-alerts.ts` (source-verified).

---

## EN-SOL-08

**Title:** Export meter fields are not covered by state invariants.

**Severity:** Low.

**Exact location:** `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState` (lines 350-363); `#assertDiversifiedState` (lines 244-331).

**What the prompt/code claims:** Invariants should survive the tick and year boundary.

**What current source actually does:** Only `outageDaysRemaining`, `generatorKw` and `generatorFuelL` are checked. `exportMeterKwh`, `exportedKwh`, `exportCreditCents`, `exportCreditTotalCents`, `exportCreditSequence`, `lastExportSequence` are unbounded/not validated.

**Why it matters:** A corrupt negative meter or sequence would silently change settlement and could re-open a paid balance.

**Exact fix:** In `assertLeverageState`, require each meter field to be a non-negative safe integer and `lastExportSequence <= exportCreditSequence`.

**Positive regression scenario:** A state with `exportMeterKwh: -1` is rejected.

**Negative regression scenario:** A normal settled state passes.

Re-verified: `invariants-extra.ts#assertLeverageState:350-363` covers only outage days, generator kW and fuel; `#assertDiversifiedState:244-331` covers site readings but not `PowerState` meter fields (source-verified).

---

## EN-SOL-09

**Title:** Retiring an energy site pays the decommission payable but realizes no resale proceeds, unlike the digester branch.

**Severity:** Medium.

**Exact location:** `src/farmbench/tools/registry/diversification.ts#retire_enterprise` (energy branch lines 699-771; digester branch lines 773-865).

**What the prompt/code claims:** NAV carries 60% resale value and retire disposes of the enterprise.

**What current source actually does:** The energy branch removes the structure and clears `energyUse` but posts no proceeds. The digester branch posts `diversifiedDisposalProceedsCents` (lines 800-819). The energy resale value in NAV is therefore unrecoverable.

**Why it matters:** NAV states a resale asset the agent can never realize; divestment destroys value with no offsetting cash.

**Exact fix:** Mirror the digester branch: compute `diversifiedDisposalProceedsCents(state, site.id)` for each site and post it to cash/other_income before discharging the payable.

**Positive regression scenario:** Retiring an energy site at full condition credits 60% of capital to cash.

**Negative regression scenario:** Retiring an at-zero-condition site credits nothing, and the payable discharge still occurs once.

Re-verified: `diversification.ts:699-772` (energy branch: no proceeds posting) versus `:773-865` (digester branch posts `diversifiedDisposalProceedsCents` at `:780-819`) (source-verified).

**Improved fix:** Mirror the digester branch, but do **not** reuse `diversifiedDisposalProceedsCents` unchanged - it double-applies condition (see NEW-01). Use the already condition-adjusted `structure.resaleValueCents` (or `assetFullConditionValueCents(structure) × energyCapacityFactor(condition)` once). Regression scenarios: retiring a full-condition site credits 60% of capital; retiring a half-condition site credits 30%, not 15%; the payable discharge stays once.

---

## New findings (enhancement pass)

## NEW-01

**Title:** Disposal proceeds double-apply the condition haircut, under-paying retirement of a damaged diversified structure.

**Severity:** Medium.

**Evidence class:** source-verified.

**Exact location:** `src/farmbench/engine/diversified-enterprises.ts#diversifiedDisposalProceedsCents` (419-431, `structure.resaleValueCents * energyCapacityFactor(structure.condition)`); `src/farmbench/engine/machinery.ts#applyStructureConditionWrite` (521-533, recomputes `resaleValueCents` from the full-condition basis and the new condition).

**What current source actually does:** A structure's persisted `resaleValueCents` is already condition-scaled by `applyStructureConditionWrite` (and by conversion at condition 100). `diversifiedDisposalProceedsCents` multiplies that value by `condition/100` a second time, so at 50% condition it realizes 25% of the full-condition basis instead of 50%. The digester retire branch (`diversification.ts:780-819`) consumes this helper today; the EN-SOL-09/EN-WIN-09 fix would propagate the error to energy retirement if copied verbatim.

**Why it matters:** Divestment silently destroys resale value, and the reported proceeds disagree with the NAV basis the same structure carries.

**Fix:** Return `structure.resaleValueCents` directly (already condition-adjusted), or `assetFullConditionValueCents(structure) * energyCapacityFactor(structure.condition)` exactly once. Add a test at condition 50 asserting proceeds equal half the full-condition basis.

**Positive regression scenario:** Structure with a 540,000¢ full-condition basis at 50 condition → 270,000¢ proceeds.

**Negative regression scenario:** A pristine structure still realizes its full basis, and a 0-condition structure realizes 0.

---

## Enhancement pass summary

| ID | Original severity | Disposition |
|---|---|---|
| EN-SOL-01 | High | Confirmed - `power-system.ts:624`, `powerAvailable` 215-224 |
| EN-SOL-02 | Medium | Confirmed - `diversified-enterprises.ts:820-828` |
| EN-SOL-03 | Medium | Confirmed - `diversified-enterprises.ts:583-592` |
| EN-SOL-04 | Medium | Confirmed - quote 186-190 vs field write 660-668 |
| EN-SOL-05 | Low | Confirmed - `energyNavDeltaCentsPerAcre` 384-400 |
| EN-SOL-06 | Low | Confirmed - `observe-views.ts:1267-1277`, `profit-opportunities.ts:941-945` |
| EN-SOL-07 | Medium | Confirmed - no Night caller; no deadline alert |
| EN-SOL-08 | Low | Confirmed - `invariants-extra.ts:350-363` |
| EN-SOL-09 | Medium | Confirmed - `diversification.ts:699-772` vs `:773-865`; fix improved |
| NEW-01 | Medium | New - disposal proceeds double-apply condition |

Counts: 9 confirmed / 0 corrected / 0 invalidated / 1 new. Fix assessments: EN-SOL-09 needs improvement (do not reuse the double-conditioned helper); all others are valid as written, but EN-SOL-01's fix is the same canonical fix as PE-01/EN-WIN-01 and must land once in `power-system.ts`. Line numbers in some stage documents have drifted after refactors; the cited symbols all still exist. No runtime probe was performed; all dispositions are source-verified.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ENERGY-STRUCT` - Energy/digester structures cannot be sold from a live site; retire pays resale once. Source: `tools/registry/structures.ts; tools/registry/diversification.ts`. Test: `tests/unit/engine/enh-energy-structure-sale.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
