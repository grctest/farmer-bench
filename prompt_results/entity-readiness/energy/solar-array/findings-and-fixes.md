# Findings and fixes - solar array

Evidence base: current source at `/workspace/farmer-bench/src/farmbench`; no runtime probe was performed (unattended batch, source-only). Prior finding ids are kept where the same defect still exists in current source, but every status below was re-derived from today's code, not copied from an earlier report.

Severity scale: Critical (core-loop blocker, state corruption, harness crash, money mint) / High (advertised capability dead, materially misleading, economically exploitable, major compliance gap) / Medium (partial mechanic, hidden state, material agent friction) / Low (localized schema/document/helper drift).

## Open findings

### EN-SOL-01 - Conversion accepts already-occupied fields (Medium)

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (guards only at lines 651-660); reverse direction at `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` (line 760 filter) and the pasture assignment path.
- **Symptom:** Only `field.cropStand` and `field.energyUse` are refused. A field carrying `perennialBlock`, `enterpriseUse: 'conservation_easement'`, a fish pond, an active pasture lease, `intercrop` or `protectedStructure` converts successfully. The other enterprise's records, and its NAV (perennial bucket, pond structure), stay on the same acres while the energy site also earns. The reverse direction is open too: `enroll_land_enterprise` filters only on `enterpriseUse === undefined`, so an energy field can still be enrolled in a conservation easement (and get its annual payment) after conversion.
- **Why it matters:** two enterprises priced on one field, one of them unusuable, and an easement payment on land that has been developed. Not a money mint, but a real double-use and NAV-honesty defect.
- **Fix:** in `convertFieldToEnergy`, before the cap check, refuse `FIELD_OCCUPIED` (registered code) with a reason and enabling tool for each of: `field.perennialBlock` (`remove_perennial_block`), `field.enterpriseUse` (`terminate_land_enterprise`), `fishPondForField(state, fieldId) !== undefined` (pond removal path), `field.protectedStructure`, `field.intercrop`, and a non-terminated lease with `pastureFieldId === fieldId`. In `enroll_land_enterprise`, add `field.energyUse === undefined` to the field filter, and do the same in pasture assignment.
- **Regression scenarios:**
  - Positive: converting a clean, empty field still returns OK and posts capital + decommission once; NAV moves by `resale - capital - liability`.
  - Negative: converting a field with an established perennial block returns `FIELD_OCCUPIED` with `enablingTool` and leaves ledger, cash, structures and fields byte-identical; enrolling an energy field returns a specific refusal and pays nothing.

### EN-SOL-02 - A staged conversion blocks the whole field (Medium)

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (field write at 741-749; `staged` flag at 789); `src/farmbench/engine/agronomy.ts:1302` skips crop development on any `energyUse`.
- **Symptom:** `acres` below the field size converts only those acres (capacity and revenue are staged), but `energyUse` is written on the whole field, so every remaining acre stops cropping. The result says `staged: true` without warning about the crop loss.
- **Why it matters:** the agent pays for 1 acre of energy and loses the productive use of the rest; materially misleading quote/effect pair.
- **Fix:** either (a) refuse partial conversion until partial land use exists (`VALIDATION_ERROR`/`NOT_SUPPORTED` when `convertedAcres < field.acres`), or (b) persist `energyUse.acres` and make `agronomy.ts` skip only the committed share (zones or acres), with `convertFieldToEnergy` refusing further staged conversions beyond the field. Option (a) is the minimal honest fix.
- **Regression scenarios:**
  - Positive (b): a 1-acre conversion on a 40-acre field leaves 39 acres plantable and the crop NAV of those acres intact.
  - Negative (a): a staged request returns a specific code, posts nothing, and the field stays fully croppable; a full conversion still succeeds.

### EN-SOL-03 - Settlement is not tied to ownership time and has no deadline alert (Medium)

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (window at 883-889, floor at 915-919); `src/farmbench/tools/registry/diversification.ts:270-273` (always sums `ENERGY_SETTLEMENT_DAYS`).
- **Symptom:** The season weather is always days 1..365 of the weather year, whatever `installedDay` is and however few days the site has existed. A site converted on day 364 can settle a full annual contract immediately and again next year; there is no pro-rating of generation or of the floor. There is also no Night caller and no deadline notice: `settlementDueDay: 365` is a label, and a year that is skipped is silently forfeited because the next settlement only keys the current year (no catch-up).
- **Why it matters:** a one-off full-year payment for a one-day ownership, and a hidden forfeiture path. Not unbounded, but economically exploitable and a material agent trap.
- **Fix:** derive the summation window from ownership - for the installed year sum days `installedDay..365` (or elapsed days), and prorate `floorCents` by `windowDays/365` - and add a year-end deadline notice/opportunity (`settle_energy_contracts`) when `lastSettledYearIndex !== clock.yearIndex` after, say, day 330. Alternatively refuse settlement until a full year has elapsed.
- **Regression scenarios:**
  - Positive: a site installed on day 200 settles only 166 days of weather with a prorated floor; a year-end notice names the settlement tool.
  - Negative: a site installed on day 364 cannot collect the full annual contract in year 0, and a second settlement in the same year still returns `ALREADY_SETTLED` with no posting.

### EN-SOL-04 - The export meter is a standing receivable with no settlement prompt (Medium)

- **Where:** `src/farmbench/engine/power-system.ts#settlePowerExport`; `src/farmbench/engine/observe-views.ts:1346-1357`; `src/farmbench/tools/registry/operations.ts:874`.
- **Symptom:** Export kWh is credited by the contract settlement and can only be cashed by an explicit second tool call. There is no Night settlement and no deadline/alert; a grid outage holds the meter for its duration, and nothing but a passive status field asks the agent to settle. The balance can stand for a whole run.
- **Why it matters:** half the entity's revenue can remain a receivable indefinitely; the prompt exists to surface exactly this class.
- **Fix:** add an actionable notice (or opportunity with a due day) when `exportMeterKwh > 0`, naming `sell_power_export` and the tariff, and raise it again at year end; optionally settle automatically on the last Night of the year when the grid is up (single call to `settlePowerExport` under its existing once key).
- **Regression scenarios:**
  - Positive: a positive meter produces a notice with the enabling tool and the quoted credit; settling clears it.
  - Negative: an empty meter or a grid-down state produces no settlement and no cash.

### EN-SOL-05 - Conversion response `navDeltaCents` mixes revenue into an asset delta (Low)

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#energyNavDeltaCentsPerAcre` (384-400), used at 791; compare `#digesterNavDeltaCents` (1035-1042).
- **Symptom:** `resale + annualRevenue - capital - decommission` counts one year of contract revenue as an asset. On the converted state `computeNav` moves by `resale - capital - liability` (e.g. -450,000c/acre for solar, not -330,000c/acre). The digester quote uses a different formula (which nets to 0), so the two status numbers are not comparable.
- **Fix:** report the actual NAV delta (`computeNav(after).total - computeNav(before).total`) or rename the field to `seasonMarginCentsPerAcre` and use one method for both enterprises.
- **Regression scenarios:**
  - Positive: `data.navDeltaCents` equals the measured `computeNav` difference on the conversion result.
  - Negative: a test asserts the field is not the revenue-inclusive figure and that energy and digester use the same method.

### EN-SOL-06 - NAV does not consume `energyCapacityFactor` (Low)

- **Where:** `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (603-611) and `#uptimeConditionAdjustment` (1225-1236); `src/farmbench/engine/diversified-enterprises.ts#energyCapacityFactor` (123-126); `src/farmbench/tools/registry/diversification.ts:476-504`.
- **Symptom:** Generation derates linearly with structure condition, while NAV prices the structure's resale basis (full basis minus one condition write-down). The status row publishes `conditionFactor` next to NAV fields, implying it prices the asset, but it does not. This is the prompt's SO-02: an inconsistency, not a double count.
- **Fix:** either document the split in the status payload (`generationConditionFactor` vs `navConditionBasis: 'resale'`) or make NAV and generation share one condition curve; do not add a second write-down for the same wear.
- **Regression scenarios:**
  - Positive: a damaged structure's NAV equals its recorded resale and its generation factor equals condition/100, both published with distinct labels.
  - Negative: a test asserts NAV does not apply the capacity factor twice (no additional write-down beyond the resale basis).

### EN-SOL-07 - The `energyExport` slice's digester disjunct is always false (Low)

- **Where:** `src/farmbench/engine/observe-views.ts:1346-1357`; `src/farmbench/engine/diversified-enterprises.ts#digesterNavDeltaCents` (1035-1042).
- **Symptom:** `digesterNavDeltaCents()` is exactly `1,000,000 + 1,200,000 - 2,000,000 - 200,000 = 0`, so `digesterNavDeltaCents() > 0` can never hold. The slice is therefore meter-only, and a digester-only farm never sees its energy export slice (the digester revenue is visible only through `get_enterprise_status`).
- **Fix:** gate on the presence of a digester record (`(state.extendedSystems?.diversified?.digesters.length ?? 0) > 0`) or delete the dead disjunct.
- **Regression scenarios:**
  - Positive: a digester-only farm gets an `energyExport` slice with its annual revenue.
  - Negative: a farm with neither a meter nor a digester gets no slice.

### EN-SOL-08 - `site` alias is admitted but never read (Low)

- **Where:** `src/farmbench/tools/input-schema-fallbacks.ts:98` (`convert_field_to_energy: ['technology', 'site']`).
- **Symptom:** The handler reads `fieldId`/`field_id` only (`diversification.ts:237`). `site` is counted as handler surface by `handlerArgSurfaceFor`, yet it is ignored with no `ignoredArgs` echo, contradicting the documented alias policy ("every key here is read by a handler").
- **Fix:** replace `site` with `fieldId`/`field_id`, or make the handler read `site` as a field alias and echo it when used.
- **Regression scenarios:**
  - Positive: `handlerArgSurfaceFor('convert_field_to_energy')` no longer claims `site`; a call with `field_id` still converts.
  - Negative: a call supplying only `site` is rejected as unknown rather than silently converting a different (or no) field.

### EN-SOL-09 - Duplicated clear-sky constant and nominal catalog price authority (Low)

- **Where:** `src/farmbench/engine/diversified-enterprises.ts:804` (`CLEAR_SKY_SOLAR_MEAN_MJ`, private) vs `src/farmbench/engine/weather.ts:354` (`CLEAR_SKY_SOLAR_MEAN_MJ`, private); `src/farmbench/engine/power-system.ts#catalogPowerPrices` (68-86).
- **Symptom:** The docs call the clear-sky mean shared, but it is copy-pasted; a change to one leaves the energy fallback pricing a different envelope. `catalogPowerPrices` accepts a catalog object but no production caller supplies one, so the "catalog-backed" tariff is always the two defaults.
- **Fix:** export the constant from `weather.ts` and import it in `diversified-enterprises.ts`; thread a real catalog into `catalogPowerPrices` or state in the docs that the published defaults are the only current authority.
- **Regression scenarios:**
  - Positive: one constant - changing it moves both weather and the energy fallback; a catalog-supplied price reaches settlement.
  - Negative: no second copy exists to drift.

### EN-SOL-10 - Rejection guidance and status fields are incomplete (Low)

- **Where:** `src/farmbench/engine/diversified-enterprises.ts:662-664` (cap), `:870-878` (duplicate), `:1022` (`conditionFactor: settlements[0]`), `:994` (`lastSettledSolarMjTotal` on wind sites); `src/farmbench/engine/power-system.ts:695-704` (`NO_POWER_EXPORT`).
- **Symptom:** The 20-site cap names no enabling tool; `ALREADY_SETTLED` gives no next-year hint; the settlement result reports only the first site's condition factor; wind sites record a solar total they never used; the empty-meter rejection does not say the meter is empty (only `exportMeterKwh: 0`).
- **Fix:** add `enablingTool: 'retire_enterprise'` to the cap refusal, `nextYearIndex` to `ALREADY_SETTLED`, per-site factors (or an array) to the result, stamp the solar total only for solar, and a `reason: 'meter_empty'` to `NO_POWER_EXPORT`.
- **Regression scenarios:**
  - Positive: each refusal carries the actionable next step; a two-site settlement returns two condition factors.
  - Negative: the added fields do not change any posted amount or code.

### EN-SOL-11 - Reconversion after divestiture can be refused by stale once keys (Low)

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#diversifiedLifecycleKey` (448-450), `#nextDiversifiedAssetId` (486-499), the replay guard at 704-712.
- **Symptom:** After `retire_enterprise` clears all sites, the id allocator restarts at `ENERGY-<year>-1`. A reconversion on the same day with the same acreage produces the same lifecycle key and capital, so the retired asset's `energy-capital:`/`decommission-book:` once keys refuse it as `ALREADY_CONVERTED` even though no live site exists. The guard is anti-mint by design, but it blocks a legitimate second installation.
- **Fix:** include a persisted installation ordinal or the field's conversion sequence (a high-water mark that never resets) in `diversifiedLifecycleKey`, so a new installation cannot collide with a retired one.
- **Regression scenarios:**
  - Positive: convert -> retire -> convert the same field on the same day with the same acreage succeeds and posts once.
  - Negative: replaying the same conversion (same state) still refuses with no extra posting.

## Re-derived as resolved in current source (not open)

| Prior item | Current evidence |
|---|---|
| Export settlement gated on `powerAvailable` instead of `gridUp` | `settlePowerExport` refuses `!power.gridUp` with `GRID_DOWN` regardless of generator (`power-system.ts:661-671`); committed `tests/unit/energy-fixes-export.test.ts` F-03 pins it. |
| Contracted-floor revenue non-monotone | `revenue = max(floorCents, contractedKwh x price)` (`diversified-enterprises.ts:926-929`), monotone; the floor is a constant of the catalog contract. |
| Disposal proceeds double-applied the condition factor | `diversifiedDisposalProceedsCents` returns `structure.resaleValueCents` once (`:425-432`). |
| Retirement left an unattributed payable / didn't clear `energyUse` | `retireDiversifiedEnterprise` discharges each asset once under a once key, refuses when cash + proceeds cannot cover, and clears every `energyUse` (`:1398-1510`). |

## Notes that are not defects

- The contracted floor paying on a fully failed structure is the published contract guarantee (`ENERGY_CONTRACTED_FLOOR_SHARE`), not a mint.
- The fixed 365-day summation horizon is a deliberate anti-cherry-pick choice (comment at `ENERGY_SETTLEMENT_DAYS`, `:275-281`); EN-SOL-03 is about the missing ownership pro-rating and deadline, not about the fixed horizon itself.
