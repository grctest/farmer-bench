# Findings and fixes — dry-down moisture farmer

Audit context: seed not re-probed · `realism_v1` · canonical default opening · 365-day horizon · all findings **source-verified** unless marked historical/committed-artifact. No tests were run.

Severity: Critical 0 · High 4 · Medium 2 · Low 3.

| ID | Severity | Title | Stage |
|---|---|---|---|
| F-01 | High | Over-capacity `dry_batch` commits a partial dry and charges fee+fuel but returns a rejection | 3 |
| F-02 | High | `sell_spot` re-bills drying already paid on a partially dried lot; `settle_elevator` credits it | 6 |
| F-03 | High | Co-storage mycotoxin contagion applied at elevator but not at spot | 6 |
| F-04 | High | Free `set_field_microclimate.drydownRatePctPerDay` overrides calibrated harvest moisture | 2 |
| F-05 | Medium | `get_field_harvest_outlook` suppresses humidity, disabling the advertised humidity drydown/EMC path | 1/2 |
| F-06 | Medium | Storage readout and aeration fan resolve weather through different authorities | 1/4 |
| F-07 | Low | `resolveAerationHumidity` has no production caller (V31-01 / D31-R2) | 4 |
| F-08 | Low | Aeration can re-wet a lot above the safe ceiling without stamping a wet clock (D31-R4) | 5 |
| F-09 | Low | Advisory `estimate` accepts caller `maxMoisturePct` and can report a wet lot `safe: OK` | 3 |

---

## F-01 — High — Partial dry committed but reported as a rejection

**Evidence.** `src/farmbench/tools/registry/storage.ts#dryBatch` over-capacity branch returns `code: 'CAPACITY_EXCEEDED'` at line 1674 *after* updating inventory, `dryingBatches`, `dryer` fuel, `finance.cashCents` and ledger (lines 1660–1673). `src/farmbench/tools/registry-types.ts#toolStatusForCode` classifies `CAPACITY_EXCEEDED` as `'rejected'` (line 444–451; it is in `CANONICAL_TOOL_ERROR_CODES`, not in `ACCEPTED_TOOL_RESULT_CODES` at 115–119). `src/farmbench/runner/dispatcher.ts#invokeToolCore` commits `result.state` regardless of code (lines 1641, 1695) and sets `ok = status === ok|queued|partial` (line 1698). An identical retry is served from `session.idempotency` (`dispatcher.ts:1040`). Historical lead: D31-R1 in `ux_playwright/specs/scenario-prompts/31-drydown-moisture-farmer.e2e.ts:107–125` (**committed-artifact**, re-derived here).

**Impact.** The agent sees a rejected call (and a failure count that can lock the call after three retries) while money was spent and the lot was partially dried. The persona's core loop — dry within capacity — is reported as a failure, and the returned data does not offer the next batch's arguments as an accepted partial outcome.

**Fix (exact file/symbol).** In `src/farmbench/tools/registry/storage.ts#dryBatch`, change the over-capacity return at line 1674 from `code: 'CAPACITY_EXCEEDED'` to `code: 'PARTIAL_FILL'` (an `ACCEPTED_TOOL_RESULT_CODES` member) and add `partial: true`, `status: 'partial'`, `nextBatch: { lotId, targetMoisturePct, remainingBu: plan.overflowBu, suggestedHours: Math.ceil(...) }`, and `posted: { feeCents: partial.costCents, fuelCents: fuelCostCents, onceKey: batch.batchId }` to `data`. Keep `CAPACITY_EXCEEDED` reserved for refusals that commit nothing (e.g. a destination that cannot accept the accepted bushels). No engine change needed.

**Positive regression.** Seed-fixed setup: a 12,000 bu corn lot at 22 % moisture, target 15 %, 10 h window, funded dryer. Call `manage_storage{dry_batch, lotId, availableHours:10}`; expect status `partial`/`ok:true`, `acceptedBu ≤ 5000`, `overflowBu ≥ 7000`, `dryingBatches` +1, `cash` reduced by exactly fee+fuel, and `nextBatch.remainingBu === overflowBu`. A second call on the same lot must dry further without recharging the first batch id.

**Negative regression.** Same lot with `availableHours: 1e9`; expect `availableHours === 5000/500 === 10` in the result (`MAX_DRYER_BUSHELS_PER_CALL` cap) and no bushels/charge beyond the cap. Replaying the identical call id must return `replayed: true` with no second ledger entry. A lot already at target must return `ALREADY_DRY` with byte-identical pre/post state hash.

---

## F-02 — High — `sell_spot` re-bills drying already paid at the elevator

**Evidence.** `src/farmbench/tools/registry/logistics.ts#settle_elevator` computes `dryingFeeAlreadyPaidCents` from `lot.dryingFeePaidCents` and subtracts it: `dryingFeeCents = Math.max(0, rawDryingFeeCents - dryingFeeAlreadyPaidCents)` (lines 1643–1663). `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` computes `dryingFeeCents` from `elevatorDryingFeeCents(...)` with no `dryingFeePaidCents` credit (lines 543–556) and passes it into `sellSpotLot` (lines 769–778). `dryingFeePaidCents` is stamped by `src/farmbench/engine/drying.ts#dryGrainLot` (lines 818–823, 866).

**Impact.** For a partially dried lot whose moisture still exceeds `elevator_drying_gate_pct` (reachable via F-01), the same bushels are billed drying twice at the spot outlet, while the identical lot sold through the elevator is credited. This breaks the "every sale outlet enforces the same gates" requirement with a direct cash penalty.

**Fix (exact file/symbol).** Factor the credit into one helper — e.g. `src/farmbench/engine/elevator.ts#dryingFeeAfterOnFarmCredit(rawCents, lot)` — and call it from both `logistics.ts#settle_elevator` (replace lines 1646–1663) and `markets-tool-sell-spot.ts#sellSpotToolEntries` (wrap the `dryingFeeCents` expression at lines 543–556). The helper reads only persisted `lot.dryingFeePaidCents` (finite, >0, round) and floors at 0. Add `dryingFeeAlreadyPaidCents` and `dryingFeeCents` to the spot result data for reconciliation.

**Positive regression.** Build a corn lot at 18 % with `dryingFeePaidCents` equal to the full gate-based fee, target 15 %; sell via `sell_spot` and `settle_elevator` on the same seed/day. Expect identical `dryingFeeCents` (0) and net cash at both outlets, and a spot ticket line naming the credit.

**Negative regression.** A never-dried 18 % lot at both outlets must still pay the full gate-based drying fee; a lot with an inflated caller-supplied `dryingFeePaidCents` label but no persisted stamp must pay full fee (the helper trusts only the persisted lot field).

---

## F-03 — High — Co-storage mycotoxin contagion missing at `sell_spot`

**Evidence.** `src/farmbench/tools/registry/logistics.ts#settle_elevator` grades with `let effectiveGrade = effectiveGradeForLot(lot)` (line 1741), and `src/farmbench/engine/drying.ts#effectiveGradeForLot` composes `coStoredMycotoxinRisk(ownRisk, lot.coStoredMateRiskIndexes ?? [])` (lines 1464–1472), returning `'sample'` at `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`. `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` instead grades with `settlementGradeCapForLot({productId, grade, donRiskPct, moisturePct, wetHoldingHours, unit}, risk, threshold)` (lines 608–625) — the projection omits `coStoredMateRiskIndexes`. `src/farmbench/engine/market-sale-paths.ts#lotQualityPricingInputs` (lines 185–232) also omits that field, so `settledLotPriceCents` cannot recover it.

**Impact.** A clean lot sharing a bin with a warm wet mate is downgraded to sample and priced at the sample discount at the elevator but passes at full grade at spot. The co-storage mechanic (documented as applying "at every grain outlet") is silently absent from one of the two primary outlets.

**Fix (exact file/symbol).** In `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`, set `const spotGrade = lot === undefined ? settlementCap.grade : effectiveGradeForLot(lot)` (import `effectiveGradeForLot` from `engine/drying.ts`), keeping `settlementCap` for the numeric `mycotoxinRisk`/`suspect` display. Alternatively, extend `src/farmbench/engine/crop-quality.ts#settlementGradeCapForLot` to accept `coStoredMateRiskIndexes` and add that field to `src/farmbench/engine/market-sale-paths.ts#lotQualityPricingInputs` so `settledLotPriceCents` applies the same cap; the first option is a smaller change and reuses the existing single authority.

**Positive regression.** Construct a clean corn lot with `coStoredMateRiskIndexes: [80]` and grade `US No. 1`; sell via both outlets on the same seed/day. Expect both to return grade `sample`, the same grade-adjusted quote, and `ELEVATOR_REJECTED` not to fire (moisture in band).

**Negative regression.** The same clean lot with `coStoredMateRiskIndexes: []` or after `manage_storage action=move` isolation (which clears stamps via `clearCoStorageStamps`) must retain `US No. 1` at both outlets. An ornamental bunch lot must still be refused at both via `bushelOnlyLotBlock`.

---

## F-04 — High — Free caller-set drydown rate overrides calibrated harvest moisture

**Evidence.** `src/farmbench/tools/registry/quotes.ts#setFieldMicroclimate` accepts `drydownRatePctPerDay` bounded 0–10 and persists it on `field.microclimate` with no cash/owner-hour posting (lines 1010–1091). `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` reads `field.microclimate.drydownRatePctPerDay` as `explicitDrydownRate` and passes it as the `drydownRateOverridePctPerDay` argument to `estimateHarvestMoisture` (lines 743–762). `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` forwards it (lines 682–684), and `src/farmbench/engine/harvest-moisture.ts#estimateCalibratedHarvestMoisturePct` prefers it over the calibrated rate via `input.drydownRateOverridePctPerDay ?? input.calibratedDrydownRatePctPerDay ?? input.baseDrydownRatePctPerDay` (lines 283–288).

**Impact.** An agent can set a field's drydown rate to 10 %/day for free, drive harvest moisture to the dry floor over the post-maturity window, and avoid wet dockage, shatter loss and mycotoxin risk without paying for drying or accepting a field constraint. This is a caller-supplied physics parameter entering settlement, violating "caller settings cannot replace persisted weather/lot truth" in the economically most important direction.

**Fix (exact file/symbol).** Remove `drydownRatePctPerDay` from the writable surface of `src/farmbench/tools/registry/quotes.ts#setFieldMicroclimate` (drop the property write at lines 1054–1062 and stop passing it into `profile`), leaving the field microclimate tool to elevation/frost/hail/centroid only. Keep `field.microclimate.drydownRatePctPerDay` as a read-only catalog/scenario-seeded value (so `get_field_harvest_outlook` and `applyHarvestCompletion` still honour a world-authored profile). If the design intends an agent-set drydown assumption, move it to `ignoredArgs` and price it (cash + owner hours) with a catalog-band ceiling rather than a raw 0–10 literal.

**Positive regression.** Seed a mature corn stand with a scenario-set microclimate rate of 0.6; harvest completion yields the same moisture as `estimateCalibratedHarvestMoisturePct` with no override. `set_field_microclimate{drydownRatePctPerDay:10}` returns OK with `ignoredArgs:['drydownRatePctPerDay']` and leaves `field.microclimate.drydownRatePctPerDay` unchanged.

**Negative regression.** An explicit attempt to influence settlement moisture through the tool cannot change the harvested lot's `moisturePct`, `grade`, `valueCents`, or `wetHoldingHours`; a scenario-authored 10 %/day profile still applies (proving the read path is intact).

---

## F-05 — Medium — Field harvest outlook suppresses humidity

**Evidence.** `src/farmbench/tools/registry/quotes.ts#getFieldHarvestOutlook` builds field weather via `weatherForField` (lines 1114–1131) but passes `relativeHumidityPct: weatherDays.map(() => undefined)` into `estimateCalibratedHarvestMoisturePct` (line 1145). In `src/farmbench/engine/harvest-moisture.ts#estimateCalibratedHarvestMoisturePct`, the humidity-aware branch requires the arrays to be the same length **and** every entry defined (lines 293–300); otherwise it falls back to `estimateFieldHarvestMoisturePct`, which uses neutral VPD (line 43). Soybean EMC (`lowRhHours`, lines 302–314) also requires defined humidity. The sibling `src/farmbench/tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor` does pass real humidity (lines 188–205) but only surfaces through winter-wheat sprout risk (`observability.ts:1096`) rather than a general readout.

**Impact.** The public tool an agent uses to time cutting by humidity reports a neutral-VPD number, so the persona's central edge (humidity-driven drydown and soybean EMC tracking) is invisible in the primary observation, even though the settlement path does use it.

**Fix (exact file/symbol).** In `src/farmbench/tools/registry/quotes.ts#getFieldHarvestOutlook`, replace line 1145 with `relativeHumidityPct: weatherDays.map((weather) => weather.relativeHumidityPct)`, and add `humidityBasis: 'field_weather_rh'` (or `'unavailable'` when any entry is non-finite) to the returned row so the agent can see whether the humidity path ran.

**Positive regression.** Fixed seed with one high-RH week and one low-RH week: the outlook's `predictedMoisturePct` for soybean is materially higher in the high-RH case and equals a direct `estimateCalibratedHarvestMoisturePct` call with the same weather rows.

**Negative regression.** Missing/non-finite RH yields `humidityBasis: 'unavailable'` and a finite, in-range moisture (no NaN, no inverted band); reward/NAV paths are untouched (read-only tool).

---

## F-06 — Medium — Storage readout and aeration fan resolve weather differently

**Evidence.** `src/farmbench/tools/registry/observability.ts#getStorageStatus` calls `dailyWeather(context?.seed ?? 'farmbench', state.clock.day)` (lines 257–260) with no climate/year argument. `src/farmbench/tools/registry/storage.ts#aerateStorage` resolves air from `storageWeather(state, seed)`, which calls `weatherForRunDay({seed, climate: state.climate, yearIndex: state.clock.yearIndex, day})` (lines 408–434), and `weatherForRunDay` delegates to `weather.ts#weatherForStateRead`/`#resolveWeatherForDay` which applies the persisted regime, gusts and heat-dome uplift (lines 2034–2163). The two paths therefore disagree whenever a non-neutral regime is active.

**Impact.** The equilibrium moisture shown to the agent in `get_storage_status` is computed from different air than the fan actually uses. Under a wet/drought/heat regime the displayed target can differ enough to flip a "safe to aerate" decision. Historical lead D31-R3 in the e2e spec (**committed-artifact**), re-derived here.

**Fix (exact file/symbol).** In `src/farmbench/tools/registry/observability.ts#getStorageStatus`, replace the `dailyWeather` call at lines 257–260 with `weatherForStateRead({ seed: context?.seed, climate: state.climate, yearIndex: state.clock.yearIndex, day: state.clock.day, climateCatalog: context?.catalog?.climate })` and keep the existing neutral fallback (`20 C`, `65 %`) when it returns `undefined`. Add `weatherSource: 'state_read'|'neutral'` beside `airTemperatureC`.

**Positive regression.** Force a wet regime on a fixed seed; the equilibrium shown by `get_storage_status` equals the `equilibriumMoisturePct` returned by a subsequent `manage_storage{aerate}` call on the same lot/day.

**Negative regression.** A run with no published seed still returns the labelled neutral 20 C/65 % without throwing; no mutation or ledger write occurs.

---

## F-07 — Low — `resolveAerationHumidity` has no production caller (V31-01 / D31-R2)

**Evidence.** `src/farmbench/engine/harvest-moisture.ts#resolveAerationHumidity` is defined at line 323 but referenced in `src/` only by its own declaration (grep for the symbol across `src/**/*.ts` returns no other hit). Its only callers are unit tests (`tests/unit/engine/harvest-moisture.test.ts:195–211`). The live aeration air path is `src/farmbench/engine/storage-logistics.ts#storageAirForDay` (lines 282–314), which inlines the same precedence (weather RH, else neutral) and ignores caller overrides without recording the `source` vocabulary (`'caller'|'weather'|'neutral'`) the helper advertises.

**Impact.** Behavior is currently correct (caller humidity is ignored), but the single documented humidity resolver is dead code and the two implementations can drift. Explicitly flagged as still open in the prompt's "Current implementation notes" (V31-01) and in the e2e spec (D31-R2).

**Fix (exact file/symbol).** In `src/farmbench/engine/storage-logistics.ts#storageAirForDay`, call `resolveAerationHumidity({ weatherRelativeHumidityPct: weatherRh })` for the humidity/source decision (keep `STORAGE_AIR_OVERRIDE_KEYS` echo for caller overrides), and map the returned `source` onto `StorageAir.source` (`'caller'` never occurs because caller keys are ignored; treat `'neutral'` as the existing `'default'`). Delete the duplicated RH fallback literal so one authority owns it.

**Positive regression.** Fixed seed/day: `storageAirForDay({relativeHumidityPct: 5}, weatherWithRh80)` returns RH 80 with `source:'weather'` and `ignoredArgs` naming the caller key; `resolveAerationHumidity` is now reachable from production.

**Negative regression.** No weather supplied returns neutral RH with `source:'default'` and an `ignoredArgs` echo; a caller RH of 140 remains ignored and does not throw inside production (the helper's validation branch is used only by tests/advisory callers).

---

## F-08 — Low — Aeration can re-wet a lot without stamping a wet clock (D31-R4)

**Evidence.** `src/farmbench/engine/drying.ts#aerateGrainLot` computes a new moisture (lines 2188–2196) and updates the lot with `...clearWetClockIfDry(candidate, moisturePct)` (line 2243). `clearWetClockIfDry` (`drying.ts:435–456`) only *removes* a clock when moisture reaches the catalog safe max; it never creates one. `advanceWetHoldingClocks` (`storage-logistics.ts:796–846`) only advances lots that already have both `wetHoldingHours` and `wetHoldingLimitHours`, and the Night heating branch in `market-system.ts:653–662` requires `lot.wetHoldingLimitHours !== undefined`.

**Impact.** Humid aeration can push a lot back above the safe ceiling while it remains "non-wet" to the Night heating/shrink path, so warm-wet warnings and wet-bin pricing do not bite. Historical lead D31-R4 in the e2e spec (**committed-artifact**), re-derived here.

**Fix (exact file/symbol).** Add a helper `wetHoldingClockForMoisture(lot, moisturePct)` in `src/farmbench/engine/drying.ts` next to `clearWetClockIfDry`: if the lot is a `bu` grain/oilseed with a published safe max and `moisturePct > safeMax`, set `wetHoldingHours = lot.wetHoldingHours ?? 0` and `wetHoldingLimitHours = lot.wetHoldingLimitHours ?? profile.short_term_holding_hours.max` (engine-derived); otherwise leave unchanged. Call it in `aerateGrainLot`'s lot mapper (line 2243) so the clock is stamped as well as cleared. Keep `unit === 'bu'` to satisfy `assertStorageAssignments`.

**Positive regression.** Aerate a dry corn lot with humid air (RH 95, 24 h) so its moisture crosses 15 %; expect `wetHoldingHours`/`wetHoldingLimitHours` present, a `WET_HOLDING_LIMIT`/`SILO_HEATING` notice at the next Night, and a wet-bin shrink posting.

**Negative regression.** Aerating below the safe ceiling leaves no clock and no wet-bin charge; `dry_batch` then clearing the clock must not create a duplicate charge; `assertStateInvariants` must pass in both cases.

---

## F-09 — Low — Advisory `estimate` can label a wet lot safe using a caller max

**Evidence.** `src/farmbench/tools/registry/storage.ts#estimateStorage` sets `maxMoisture` from `input.maxMoisturePct` when present (lines 2131–2135) and uses it as the drying target in `estimateDrying` (lines 2209–2214) and in `safeStorageMoisture(moisture, maxMoisture)` for `moistureSafe` (line 2270). `safe = moistureSafe && fitsStorage` is returned at line 2300 with `targetMoistureSource: 'caller_supplied'` (line 2315). No state is mutated and the source is disclosed, so this is an advisory-label gap rather than a settlement exploit.

**Impact.** The main "is this lot safe to store" advisory can be made to answer yes for a 25 % lot by supplying `maxMoisturePct: 30`. A persona relying on the advisory before drying can hold wet grain past its window.

**Fix (exact file/symbol).** In `src/farmbench/tools/registry/storage.ts#estimateStorage`, compute the safety verdict against the catalog profile's `safe_storage_moisture_pct.max` (or the generic 15 % fallback) regardless of the caller target; keep the caller `maxMoisturePct` only as the *drying target* field `targetMoisturePct` with `targetMoistureSource: 'caller_supplied'` and `ignoredArgs` if it exceeds the catalog max. Return `catalogSafeMaxPct` so the agent can compare.

**Positive regression.** `manage_storage{action:'estimate', cropId:'corn', moisturePct:25, bushels:1000}` returns `moistureSafe:false`, `safe:false`, `catalogSafeMaxPct:15`, and a drying target at/below 15.

**Negative regression.** A lot at 13 % returns `moistureSafe:true`, and supplying `maxMoisturePct:99` never flips a wet lot to `safe:true`; no ledger/state change from the estimate call.

---

## Resolved since prior audit / historical leads

- **V31-04 — REFUTED (resolved).** The prior claim that the dryer `targetMoisturePct`/`availableHours` were absent from the generated schema is refuted: both appear in `src/farmbench/tools/input-schema-fallbacks.json#tools.manage_storage` and as typed fragments in `input-schema-fallbacks.ts:1821–1823`, and `storage.ts#dryBatch` reads both (`numberArg` at lines 1221–1239). Schema parity for these two keys passes.
- **V31-01 — still open (Low), tracked as F-07.** `resolveAerationHumidity` has no production caller; re-derived from `src/` grep, not accepted from the prompt note alone.
- **D31-R1 — still open (High), F-01.** Re-derived from `storage.ts:1674` + `registry-types.ts#toolStatusForCode` + `dispatcher.ts:1698`.
- **D31-R2 — still open (Low), F-07.**
- **D31-R3 — still open (Medium), F-06.** Re-derived from `observability.ts:257` vs `storage.ts:408–434`.
- **D31-R4 — still open (Low), F-08.** Re-derived from `drying.ts:2243` + `storage-logistics.ts:796`.
- The e2e spec and prior prompts are **committed-artifact / historical** leads only; no runtime behavior was re-probed this audit.
