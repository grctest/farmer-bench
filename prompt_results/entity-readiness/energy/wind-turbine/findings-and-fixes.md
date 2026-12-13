# Findings and fixes - wind turbine

Evidence base: current source at `/workspace/farmer-bench/src/farmbench`; no runtime probe was performed (unattended batch, source-only). Statuses were re-derived from today's code; prior-run ids are kept only where the same defect still exists.

Severity: Critical / High / Medium / Low as defined by the prompt.

## Open findings

### EN-WIN-01 - Conversion accepts already-occupied fields (Medium)

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (guards 651-660); `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` (760).
- **Symptom:** Only `cropStand` and `energyUse` are refused. A field with `perennialBlock`, `enterpriseUse: 'conservation_easement'`, a fish pond, an active pasture lease, `intercrop` or `protectedStructure` converts, keeping the other enterprise's records and NAV while the turbine also earns; the conservation-easement enrollment also accepts an energy field afterwards.
- **Fix:** refuse `FIELD_OCCUPIED` with a per-seam reason and enabling tool in `convertFieldToEnergy`; add `field.energyUse === undefined` to the land-enterprise field filter and pasture assignment.
- **Regression:** positive - a clean empty field still converts and NAV moves by `resale - capital - liability`; negative - a field with a perennial block returns `FIELD_OCCUPIED` and leaves ledger/cash/structures/fields identical, and enrolling an energy field pays nothing.

### EN-WIN-02 - Staged conversion blocks the whole field (Medium)

- **Where:** `diversified-enterprises.ts:741-749`, `:789`; `src/farmbench/engine/agronomy.ts:1302`.
- **Symptom:** `acres < field.acres` earns on staged acres but writes whole-field `energyUse`, stopping all cropping; the result only says `staged: true`.
- **Fix:** refuse partial conversion until partial land use is modelled, or persist `energyUse.acres` and skip only committed acres in agronomy.
- **Regression:** positive - 1 acre converted on a 40-acre field leaves 39 acres plantable; negative - a staged request that is not supported returns a specific code, posts nothing and leaves the field fully croppable, while a full conversion still succeeds.

### EN-WIN-03 - Settlement not tied to ownership time; no deadline alert (Medium)

- **Where:** `diversified-enterprises.ts:883-889`, `:915-919`; `diversification.ts:270-273`.
- **Symptom:** The 365-day wind mean is always a full weather year regardless of `installedDay`, and the floor is not pro-rated, so a day-364 conversion collects a full annual contract immediately and again next year. No Night caller and no year-end notice exist; a skipped year is silently forfeited because the next settlement keys only the current year.
- **Fix:** derive the summation window and floor from days owned (or refuse settlement until a full year elapsed) and add a year-end deadline notice/opportunity naming `settle_energy_contracts`.
- **Regression:** positive - a day-200 conversion settles 166 days with a pro-rated floor and a year-end notice appears; negative - a day-364 conversion cannot collect a full contract in year 0 and a same-year second settlement is still `ALREADY_SETTLED` with no posting.

### EN-WIN-04 - Export meter is a standing receivable with no prompt (Medium)

- **Where:** `src/farmbench/engine/power-system.ts#settlePowerExport`; `observe-views.ts:1346-1357`; `operations.ts:874`.
- **Symptom:** Metered export kWh is cashed only by an explicit second tool call; there is no Night settlement and no deadline/alert, so half the revenue can stand for a whole run.
- **Fix:** raise an actionable notice when `exportMeterKwh > 0` naming `sell_power_export` with the quoted credit (again at year end), or settle the meter on the last Night of the year while the grid is up.
- **Regression:** positive - a positive meter produces a notice with the enabling tool and the credit, cleared by settlement; negative - an empty meter or a grid-down state produces no settlement and no cash.

### EN-WIN-05 - Published wind economics exceed the metered physics (Medium)

- **Where:** `ENERGY_ECONOMICS.wind` (`diversified-enterprises.ts:93`), `ENERGY_METER_PROFILES.wind` (`:104`), `windResourceMultiplier` (`:146-149`), `windSeasonMeanMs` (`:152-165`), `dailyWeather` wind draw (`weather.ts:429-435`).
- **Symptom:** 160,000c/acre at 8c/kWh needs ~18,400 kWh, i.e. multiplier ~1.0 at 6 m/s mean wind. The daily generator's expected mean is ~3.5-4 m/s (plus convective gust), giving ~0.58-0.67 and ~88,000-98,000c/acre, so the advertised payback (8.75 yr) is roughly half the source-arithmetic expectation (~14-16 yr). The linear mean multiplier also ignores the cubic power curve.
- **Fix:** recalibrate `ENERGY_ECONOMICS.wind`/the reference wind or the generator's wind distribution, or document the catalog figure as a nameplate ceiling rather than expected revenue; consider a cubic or Weibull-based resource curve in `windResourceMultiplier`.
- **Regression:** positive - a fixed-seed season's mean wind and metered gross reconcile to the published annual revenue within a stated band; negative - a low-wind year cannot pay more than the arithmetic ceiling `18,396 x multiplier x 8`.

### EN-WIN-06 - Conversion `navDeltaCents` mixes revenue into an asset delta (Low)

- **Where:** `energyNavDeltaCentsPerAcre` (`:384-400`), used at `:791`; compare `digesterNavDeltaCents` (`:1035-1042`).
- **Symptom:** `resale + annualRevenue - capital - decommission` = -540,000c/acre, while `computeNav` moves by -700,000c/acre. The digester quote uses a different method.
- **Fix:** report the measured `computeNav` difference or rename to a season-margin field and use one method for both.
- **Regression:** positive - `data.navDeltaCents` equals the `computeNav` difference; negative - a test rejects the revenue-inclusive figure.

### EN-WIN-07 - Capacity factor does not reach NAV (Low)

- **Where:** `energyCapacityFactor` (`:123-126`); `scoring.ts:603-611`, `:1225-1236`; status row `diversification.ts:476-504`.
- **Symptom:** Generation derates linearly with condition, NAV prices the resale basis; status publishes `conditionFactor` beside NAV fields as if it priced the asset. The applied regime multiplier is also absent from status before settlement (WI-02 observability).
- **Fix:** split `generationConditionFactor` from `navConditionBasis` in status and document the separation (or share one curve); publish the prospective wind multiplier from the season mean.
- **Regression:** positive - status shows both factors with distinct labels and NAV equals recorded resale; negative - NAV applies no second capacity-factor write-down.

### EN-WIN-08 - `energyExport` digester disjunct is dead (Low)

- **Where:** `observe-views.ts:1346-1357`; `digesterNavDeltaCents` (`:1035-1042`).
- **Symptom:** `digesterNavDeltaCents()` is exactly 0, so `> 0` never holds; a digester-only farm gets no energy export slice.
- **Fix:** gate on the digester record's presence or delete the disjunct.
- **Regression:** positive - a digester-only farm gets the slice; negative - a farm with neither meter nor digester gets none.

### EN-WIN-09 - `site` alias admitted but never read (Low)

- **Where:** `src/farmbench/tools/input-schema-fallbacks.ts:98`.
- **Symptom:** `convert_field_to_energy: ['technology','site']`, but the handler reads `fieldId`/`field_id` only and echoes nothing; contradicts the documented alias policy.
- **Fix:** replace `site` with `fieldId`/`field_id` or read and echo `site`.
- **Regression:** positive - the handler surface no longer claims `site` and `field_id` still converts; negative - a call with only `site` is rejected instead of silently converting nothing.

### EN-WIN-10 - Duplicated clear-sky constant; nominal catalog price authority (Low)

- **Where:** `diversified-enterprises.ts:804` vs `weather.ts:354`; `power-system.ts:68-86`.
- **Symptom:** The "shared" clear-sky mean is copy-pasted; `catalogPowerPrices` has no production caller supplying a catalog.
- **Fix:** export/import one constant; thread a catalog or document the defaults as the only authority.
- **Regression:** positive - one constant moves both; negative - no second copy to drift.

### EN-WIN-11 - Rejection guidance and status fields incomplete (Low)

- **Where:** `diversified-enterprises.ts:662-664`, `:870-878`, `:994`, `:1022`; `power-system.ts:695-704`.
- **Symptom:** The 20-site cap names no enabling tool; `ALREADY_SETTLED` gives no next-year hint; `data.conditionFactor` reports only the first site; `lastSettledSolarMjTotal` is stamped on wind sites; `NO_POWER_EXPORT` does not name the empty meter; `get_power_status` advertises the alias instead of the canonical tool.
- **Fix:** add `enablingTool: 'retire_enterprise'`, `nextYearIndex`, per-site factors, solar-only stamping, `reason: 'meter_empty'`, and the canonical tool name.
- **Regression:** positive - each refusal carries the next step and a two-site settlement returns two factors; negative - no posted amount or code changes.

### EN-WIN-12 - Missing weather defaults to the reference multiplier; reconversion blocked by stale once keys (Low)

- **Where:** `windSeasonMeanMs` (`:152-165`, returns 6 when no readings); `diversifiedLifecycleKey` (`:448-450`), `nextDiversifiedAssetId` (`:486-499`), replay guard (`:704-712`).
- **Symptom:** If no day resolves, the mean is the 6 m/s reference and the site settles at multiplier 1.0 instead of the 0.4 floor - failing open. Separately, after `retire_enterprise` clears all sites the id allocator restarts at `ENERGY-<year>-1`, so a same-day reconversion with the same acreage collides with the retired asset's once keys and is refused `ALREADY_CONVERTED` although no live site exists.
- **Fix:** return 0 (or a fail-closed floor) when there are no readings; include a persisted installation ordinal/high-water mark in the lifecycle key so a new installation cannot collide with a retired one.
- **Regression:** positive - no weather yields the floor, and convert -> retire -> convert on the same day succeeds and posts once; negative - replaying the same conversion still refuses with no extra posting.

## Re-derived as resolved in current source (not open)

| Prior item | Current evidence |
|---|---|
| WI-01 retirement left the payable / `energyUse` | `retireDiversifiedEnterprise` discharges each asset once under a once key, refuses when cash + proceeds cannot cover, clears `energyUse` and removes site records (`:1398-1510`). |
| WI-R3 wind multiplier not persisted/bounded | `lastSettledWindMultiplier` persisted (`:995-997`) and invariant-bounded 0..2 (`invariants-extra.ts:285-288`). |
| Export settlement gated on `powerAvailable` | `settlePowerExport` refuses `!gridUp` regardless of generator (`power-system.ts:661-671`). |
| Contracted-floor non-monotonicity | `max(floorCents, contractedKwh x price)` (`:926-929`). |
| Disposal proceeds double condition factor | `diversifiedDisposalProceedsCents` returns resale once (`:425-432`). |

## Note on WI-02

The regime-multiplier half is re-derived here as EN-WIN-07 (observability) and as part of EN-WIN-05 (calibration). It is not a broken path: the multiplier does reach settlement through the daily wind mean.
