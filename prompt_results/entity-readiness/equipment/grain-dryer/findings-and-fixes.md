# Findings and fixes: Grain dryer

Counts: **Critical 0 · High 2 · Medium 2 · Low 1**.

---

## GD-01 - Heat-damage onset for dry beans is 35 C, not the advertised 60 C

- **Severity:** High
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C` (1467),
  `#DRY_BEAN_MAX_DRYING_AIR_TEMP_C` (1476), `#cropHeatDamageShare` (1530-1551).
- **Why it matters:** the entity is advertised as "heat damage only above 60 C", but a
  dry-bean lot is damaged above 35 C (`maxDryingAirTempCForCrop`). An agent planning a
  50 C bean batch believing the 60 C ceiling will silently earn a `heat_damaged` grade and a
  value haircut. The band is documented in a code comment but is not disclosed by the
  batch plan unless `cropId` is passed (`drying.ts:775-805`).
- **Fix:** surface `maxDryingAirTempC` for the lot's crop in `dry_batch` output and the
  observation, and refuse a planned air temperature above the crop ceiling instead of only
  pricing damage afterward.
- **Positive regression:** dry beans at 50 C are refused (or warned) before any value loss.
- **Negative regression:** corn at 50 C dries with zero heat share.

## GD-02 - No acquisition path ever creates the dryer asset; metered fuel is skipped

- **Severity:** High
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/state/types.ts#DryerAssetState` (539-548);
  `src/farmbench/tools/registry/storage.ts` lines 849-861, 998-999;
  `src/farmbench/engine/automation-effects.ts` (435-453).
- **Why it matters:** `state.dryer` is declared and read but no handler in the searched
  source writes it (only `serviceDryer` restores an existing one and `withDryerDisposed`
  removes one). With no dryer, `dryBatch` sets `fuelCostCents = 0` (`storage.ts:998-999`),
  so the metered fuel burn is never charged, and the `grain_dryer_controller` automation
  idles with `AUTOMATION_NO_DRYER` (`automation-effects.ts:435-444`). The fixed asset the
  audit is about cannot be obtained, so most of its lifecycle is unreachable.
- **Fix:** add a dryer acquisition/build tool (or seed the dryer in the opening state) that
  writes `state.dryer` with priced capacity/fuel and posts one capital entry; charge fuel for
  the provisional profile even when no asset is persisted.
- **Positive regression:** acquire a dryer, run a batch; fuel cost is posted to
  `fuel_expense` and the controller can dry at Night.
- **Negative regression:** without a dryer, `dry_batch` must not silently waive the fuel
  cost, or must state it explicitly.

## GD-03 - `repair_dryer` is named as the recovery tool but is not registered

- **Severity:** Medium
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/storage.ts` line 857;
  `src/farmbench/engine/infrastructure-assets.ts#serviceDryer` (2514-2565).
- **Why it matters:** the `DRYER_BROKEN` refusal tells the agent to use `repair_dryer`, but
  no such tool is registered, and `serviceDryer` has no tool caller. The recovery path is
  unreachable even though the engine cost (15000c) exists.
- **Fix:** register a `repair_dryer` (or `service_dryer`) tool that calls `serviceDryer`, or
  change the enabling tool name to one that exists.
- **Positive regression:** a broken dryer can be serviced for 15000c and then dries again.
- **Negative regression:** servicing a 100-condition dryer charges nothing.

## GD-04 - No Night wear or hazard pass on dryer condition

- **Severity:** Medium
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/state/types.ts#DryerAssetState` (`conditionPct`),
  `src/farmbench/tools/registry/storage.ts#dryerIsServiced` (395-401).
- **Why it matters:** `conditionPct` and `outOfService` are only ever read; nothing decays
  them. A dryer can never break from use, so the breakdown/repair half of the loop is dead
  in normal play.
- **Fix:** add a Night pass that reduces `conditionPct` with running hours and can set
  `outOfService`, with an observable alert.
- **Positive regression:** many batches lower condition and eventually trip
  `outOfService`.
- **Negative regression:** an idle dryer keeps its condition.

## GD-05 - `buy_automation` schema has no dryer-specific key

- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/automation-profiles.ts` (125);
  `src/farmbench/engine/automation-effects.ts` (586).
- **Why it matters:** the `grain_dryer_controller` can only be bound through the generic
  `assetKind`/`linkedId` fields; there is no `dryerId`/`capacityBuPerHour`/`fuelLitresPerBu`
  key. This is acceptable given the asset is a singleton, but it makes the controller's
  target implicit.
- **Fix:** document the singleton binding, or add a `dryerId` alias normalized in
  `fallbackArgKeysFor`.
- **Positive regression:** the controller binds to the persisted dryer unambiguously.
- **Negative regression:** a stale `linkedId` must be refused, not silently ignored.
