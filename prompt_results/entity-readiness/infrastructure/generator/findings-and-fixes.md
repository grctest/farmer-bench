# Findings and fixes

Re-derived from current source on 2026-12-29 for
`prompts/plan-prompt/infra-08-generator.md`. All findings are `source-verified`; no runtime probe
was run. Ranked Critical / High / Medium / Low.

No Critical finding was found: the generator loop is registered, reachable and mutates real state,
and no source path mints cash or crashes the harness unconditionally.

## Summary

| ID | Severity | Area | Headline |
|---|---|---|---|
| F-GEN-01 | High | Inspection clock | Overdue days double-count a year after any prior-year inspection; year-2 timely inspection risk is 0.73 |
| F-GEN-02 | High | Power seam / invariants | Generator health mutations leave `power.availabilityFactor` stale; opt-in parity invariant rejects valid repair/inspection during an outage |
| F-GEN-03 | Medium | Decay | The generator infrastructure asset has no routine or use-based condition wear |
| F-GEN-04 | Medium | Lifecycle | `dispose_infrastructure_asset` leaves the 20 kW / 100 L capacity in the power seam |
| F-GEN-05 | Medium | Recovery | Failed-generator recovery names `refuel_generator` / `settle_power_export` instead of `repair_infrastructure_asset` |
| F-GEN-06 | Medium | Service factor | `generatorInfrastructureFactor` is binary; condition 21–100 has no capacity effect |
| F-GEN-07 | Low | Status drift | `get_infrastructure_status.daysUntilDue` is year-blind and disagrees with the shared helper |
| F-GEN-08 | Low | Invariant gap | `assertInfrastructureState` does not bound inspection/failure/registration dates |
| F-GEN-09 | Low | Prerequisite disclosure | Registered generator is kW/fuel only; the `buy_automation` transfer-switch prerequisite is not disclosed in status |
| F-GEN-10 | Low | Fuel capacity | `refuel_generator` cap is fixed at 200 L and ignores the registered generator's 100 L basis |
| F-GEN-11 | Low | Flood protection | Infrastructure flood protection ignores `floodProtectionActive` (`throughDay` / year) |
| F-GEN-12 | Medium | Field gate | `validatePastureAssignment` blocks pasture on any failed asset, including a generator |
| F-GEN-13 | Low | Damage notice | `STRUCTURE_STORM_DAMAGE` reports counts, not damaged asset ids |

---

## F-GEN-01 — High — Overdue clock double-counts a year after an inspection

**Symbols:** `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays`,
`#infrastructureDaysUntilDue`; consumed by `infrastructure-assets.ts#inspectInfrastructureAsset`,
`#advanceInfrastructureNight`, `tools/registry/infrastructure.ts` `get_infrastructure_status`,
`observe-views.ts#projectAssetWatch`.

**Reality:**

```ts
const origin = asset.lastInspectedYearIndex ?? asset.registeredYearIndex ?? state.clock.yearIndex - 1;
return Math.max(0, (state.clock.yearIndex - origin) * 365 + state.clock.day - asset.dueDay);
```

`lastInspectedDay` is persisted but ignored. A generator inspected on day 100 of year 0:
- year 0 day 101 → `overdueDays = 1` (already reported overdue by `get_infrastructure_status`);
- year 1 day 100 → `overdueDays = 365` → inspection risk `min(0.95, 0 + 365 × 0.002) = 0.73`;
- Night risk on that due night, if not inspected, is `min(0.9, 0 + 0.73) = 0.73`.

This makes the intended annual inspection fail at 73% in the second year and violates the
"due every 100 days/year" contract.

**Fix:** make the due horizon year-aware from the actual last inspection. Example:

```ts
export function infrastructureOverdueDays(state, asset) {
  if (asset.lastInspectedYearIndex !== undefined) {
    const nextDueYear = asset.lastInspectedYearIndex + 1;
    return Math.max(0, (state.clock.yearIndex - nextDueYear) * 365 + state.clock.day - asset.dueDay);
  }
  const origin = asset.registeredYearIndex ?? state.clock.yearIndex - 1;
  return Math.max(0, (state.clock.yearIndex - origin) * 365 + state.clock.day - asset.dueDay);
}
```

and define `infrastructureDaysUntilDue` as `-infrastructureOverdueDays` (or mirror the same
horizon) so status, watch, inspection and Night risk all agree. Update the existing
`r45-agent3-due-date` expectation accordingly (an asset inspected in year 0 is due day 300 of
year 1, not 70 days overdue on year 1 day 5).

**Positive regression:** inspect a generator on day 100 year 0; on day 101 year 0 and day 1 year 1
`overdueDays` is 0 and status `enablingTool` is null; on day 100 year 1 `overdueDays` is 0 and
inspection risk is 0; on day 101 year 1 it is 1.
**Negative regression:** a never-inspected asset registered year 0 still accumulates
`365 + day − dueDay` at year 1 (cross-year accumulation preserved); an asset inspected past due
reports the elapsed days from the due date.

---

## F-GEN-02 — High — Generator mutations do not refresh `power.availabilityFactor`

**Symbols:** `src/farmbench/engine/power-system.ts#applyPowerAvailabilityBucket`,
`#derivePowerAvailabilityFactor`; callers missing in
`infrastructure-assets.ts#inspectInfrastructureAsset`, `#repairInfrastructureAsset`,
`#applyInfrastructureConstruction`, `#applyStructureWeatherDamage`, `#applyFloodAssetExposure`,
`#applyStorageExplosion`; parity guard `state/invariants-extra.ts#assertPowerAvailabilityParity`.

**Reality:** on `runConfig.enablePowerAvailabilityBucket`, `availabilityFactor` is persisted and
`assertPowerAvailabilityParity` enforces it equals `derivePowerAvailabilityFactor(state)` and that
`factor >= 1` implies `powerAvailable`. When the bucket is on and a grid outage is active
(`availabilityFactor < 1`, or 1 with a healthy unit), a generator failure/repair flips
`generatorInfrastructureFactor` without recomputing the bucket. The dispatcher runs
`assertStateInvariants(nextState)` after every tool call, so:
- inspecting a generator during an outage and drawing a failure is rejected `INVARIANT_VIOLATION`;
- repairing a failed generator during an outage is rejected, blocking the recovery path;
- storm/flood damage in a tick leaves the state stale until a Night `advancePowerNight` refresh.

**Fix:** centralize the post-mutation finalize. Add to
`infrastructure-assets.ts` a small helper that calls `applyInfrastructureServiceDerates` and then
`applyPowerAvailabilityBucket` (power-system does not import infrastructure-assets, so no cycle),
and use it from every asset mutation above, the repair/inspect tools, `dispose_infrastructure_asset`
and the storm/flood paths. Alternatively call `applyPowerAvailabilityBucket` unconditionally after
every generator-affecting write.

**Positive regression:** with the bucket enabled, set a 3-night outage and a healthy generator; a
failed generator leaves `availabilityFactor = 0`, `powerAvailable = false`, and invokes no
invariant failure; repairing it restores `availabilityFactor` to the derived value and
`assertStateInvariants` passes inside the same tool call.
**Negative regression:** default run (bucket off) state byte shape is unchanged because
`applyPowerAvailabilityBucket` returns the input when `powerAvailabilityBucketEnabled` is false.

---

## F-GEN-03 — Medium — No routine or use-based condition wear

**Symbols:** `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight`,
`src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`,
`src/farmbench/engine/power-system.ts#advancePowerNight`.

**Reality:** `structuresWearNight` decrements `state.structures` monthly (0.5 points per 30 days)
but not `extendedSystems.infrastructure.assets`. `advancePowerNight` wears the
`generator_auto_transfer` automation asset by 1 point per carried night, but not the `generator`
infrastructure asset. The only condition losses for a generator are a failed inspection/Night roll
(−15) and weather/flood. A generator left alone stays at condition 100 forever, so "decaying
physical state" is not true and an inspection on the due day (condition 100, overdue 0) has zero
risk forever.

**Fix:** add a bounded infrastructure wear pass. Minimum: in `advanceInfrastructureNight`, on a
30-day cadence, subtract a published provisional fraction (e.g. 0.5 points, mirroring structures)
from each infrastructure asset with condition > 0. Better: charge 0.1–0.5 point per carried
outage night specifically to `generator` assets in `advancePowerNight` (using the same 30-day wear
floor for all kinds). Publish the constant and update `lat.md/land-water.md`.

**Positive regression:** a generator at condition 100 run for 365 nights without weather ends at a
finite condition below 100, and by year 2 its due-day inspection has a non-zero risk.
**Negative regression:** an asset at condition 0 is not taken negative; a default no-power farm
with no infrastructure asset stays byte-identical.

---

## F-GEN-04 — Medium — Disposing a generator leaves its capacity in `power`

**Symbols:** `src/farmbench/tools/registry/infrastructure.ts` `dispose_infrastructure_asset`,
`src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`,
`#GENERATOR_REGISTRATION_FUEL_L`; contrast `automation-assets.ts#sellAutomationAsset` (rebuilds
power from remaining sources).

**Reality:** `dispose_infrastructure_asset` filters the asset out of
`extendedSystems.infrastructure.assets` and posts no cash. It never touches
`extendedSystems.power`. A registered generator contributes 20 kW and 100 L at registration; after
disposal `get_power_status` still reports those values, `generatorInfrastructureFactor` returns 1
because no generator assets remain (legacy neutral), and the farm keeps backup capacity without an
asset to inspect, fail, repair, or price in NAV.

**Fix:** in the dispose handler, when `asset.kind === 'generator'`, rebuild
`extendedSystems.power` from the remaining `generator` assets plus any
`generator_auto_transfer` automation assets (subtract the disposed unit's 20 kW/100 L and clear
`autoTransfer` only when no transfer source remains), then call `applyPowerAvailabilityBucket`.
Mirror the relevant part of `sellAutomationAsset`.

**Positive regression:** register a generator (20 kW/100 L), dispose it, and see
`generatorKw === 0`, `generatorFuelL === 0`, `autoTransfer === false` when no switch asset exists,
and `get_power_status.enablingTool` naming `buy_automation`/`register_infrastructure_asset`.
**Negative regression:** disposing a ditch/culvert leaves the power seam untouched; disposing a
bin with a linked structure remains refused with `PRECONDITION_FAILED`.

---

## F-GEN-05 — Medium — Failed-generator recovery names the wrong enabling tool

**Symbols:** `src/farmbench/engine/automation.ts#runNightAutomations` (both
`POWER_UNAVAILABLE` calls), `src/farmbench/engine/power-system.ts#powerLoadSheddingPolicy`,
`src/farmbench/tools/registry/operations.ts` `get_power_status` (`enablingTool:
'settle_power_export'`).

**Reality:** when `generatorInfrastructureFactor(state) === 0`, the generator is failed and
`refuel_generator` cannot clear it (and `buy_automation` cannot either). Yet the automation notice
message tells the agent "Refuel the generator or buy_automation", with
`enablingTool: 'refuel_generator'`; `get_power_status` always advertises `settle_power_export` as
the enabling tool; `powerLoadSheddingPolicy` only names `refuel_generator`. No power read exposes
the failed generator id or condition, so the agent must guess to visit `get_infrastructure_status`.

**Fix:** add a small resolver, e.g. `powerRecoveryHint(state)` in `power-system.ts`: if the power
seam is down and `generatorInfrastructureFactor(state) <= 0`, return
`{enablingTool:'repair_infrastructure_asset', failedGeneratorAssetIds}`; else if fuel ≤ 0 return
`refuel_generator`; else if `!autoTransfer` return `buy_automation`. Use it in the
`POWER_UNAVAILABLE` notices, `powerLoadSheddingPolicy` and `get_power_status`.

**Positive regression:** during an outage with a failed generator, `get_power_status` returns
`available:false`, `enablingTool:'repair_infrastructure_asset'`, and the failed asset id; repairing
clears it.
**Negative regression:** an outage with a healthy generator and empty fuel still names
`refuel_generator`; a grid-up state keeps `get_power_status.enablingTool` as the export quote tool
(or null).

---

## F-GEN-06 — Medium — Binary condition factor ignores condition 21–100

**Symbols:** `src/farmbench/engine/power-system.ts#generatorInfrastructureFactor`,
`#powerAvailable`, `#derivePowerAvailabilityFactor`;
`src/farmbench/engine/infrastructure-service.ts#infrastructureServiceFactor`.

**Reality:** `generatorInfrastructureFactor` returns 1 whenever any generator has
`failed !== true && conditionPct > 20`, otherwise 0. A generator at 21% and at 100% both deliver
`generatorKw` in `powerAvailable` and in `derivePowerAvailabilityFactor`. Meanwhile
`infrastructureServiceFactor` (used only by the status readout) is linear. So condition decay from
100 to 21 has no persisted effect on the service, contradicting "the generator is decaying physical
state".

**Fix:** make the factor capacity-proportional, reusing the published threshold, e.g.
`factor = best( (conditionPct - 20) / 80 )` with 1 at 100 and 0 at ≤20 for the best generator,
and apply it consistently in `powerAvailable` (capacity comparison) and
`derivePowerAvailabilityFactor`. Keep `failed` as a hard 0.

**Positive regression:** with an installed load of 15 kW and a 20 kW generator, condition 60
( factor 0.5 → 10 kW ) makes `powerAvailable` false and `derivePowerAvailabilityFactor` 0.5;
condition 100 restores true/1.
**Negative regression:** a single failed generator still makes the factor 0 and disables backup;
a farm with no generator asset still returns the legacy neutral 1.

---

## F-GEN-07 — Low — `get_infrastructure_status.daysUntilDue` is year-blind

**Symbols:** `src/farmbench/tools/registry/infrastructure.ts` `get_infrastructure_status`
(`daysUntilDue: Math.max(0, asset.dueDay - state.clock.day)`), versus
`src/farmbench/engine/infrastructure-service.ts#infrastructureDaysUntilDue` used by
`observe-views.ts#projectAssetWatch`.

**Reality:** the status tool returns a non-negative countdown that ignores the year, while asset
watch returns a signed value. For an asset from a prior year these disagree and the status hides
the overdue sign. It should use the single helper after F-GEN-01 is fixed.

**Fix:** replace the inline subtraction with `infrastructureDaysUntilDue(state, asset)`.
**Positive regression:** an overdue asset reports the same negative `daysUntilDue` in both
`get_infrastructure_status` and `projectAssetWatch`.
**Negative regression:** an asset due in the current year reports the same countdown as before.

---

## F-GEN-08 — Low — Date fields are not bounded by the invariant

**Symbols:** `src/farmbench/engine/infrastructure-assets.ts#assertInfrastructureState`.

**Reality:** the check validates `dueDay` 1–365 and condition 0–100, and requires dates to be
present/pair on `failed` / inspection / sweep, but does not bound `lastInspectedDay`, `failedDay`,
`lastDustSweepDay`, `registeredYearIndex`, `failedYearIndex` to legal ranges. A corrupt state can
persist day 999 or a negative year and still pass the hub.

**Fix:** require safe integers; days in `1..365` and years `>= 0` for each optional date pair
(and `failedYearIndex <= clock.yearIndex` where applicable, matching other date invariants).
**Positive regression:** a generator with `failedDay: 999` or `lastInspectedDay: 0` throws
`TypeError` at the hub.
**Negative regression:** a valid opening or registered asset with absent optional dates still
passes.

---

## F-GEN-09 — Low — Auto-transfer prerequisite is not disclosed at the registration surface

**Symbols:** `src/farmbench/tools/registry/infrastructure.ts` `register_infrastructure_asset`,
`get_infrastructure_status` (`serviceAvailable`), `src/farmbench/engine/power-system.ts#generatorUsable`.

**Reality:** `register_infrastructure_asset` for `generator` calls `installGenerator(...,
{grantAutoTransfer:false})`, so it installs 20 kW / 100 L but `generatorUsable` returns false until
a `generator_auto_transfer` automation asset sets `autoTransfer:true`. The registration result does
not mention this; `get_infrastructure_status` reports `serviceAvailable:true` because the generic
check ignores the power seam. `lat.md/scheduler.md` documents the capability split, but the tool
readout does not.

**Fix:** add a generator-specific prerequisite note to the registration result and status row
(e.g. `requiresTool:'buy_automation'` while `autoTransfer !== true`), or compute `serviceAvailable`
for `kind === 'generator'` from `generatorUsable`. Do not change the capability owner.
**Positive regression:** after registering a generator with no switch, status returns an explicit
`enablingTool:'buy_automation'` prerequisite; after `buy_automation (generator_auto_transfer)` it
clears.
**Negative regression:** after both assets exist and autoTransfer is true, status returns
`serviceAvailable:true` under normal grid conditions.

---

## F-GEN-10 — Low — Refuel tank cap ignores the registered generator basis

**Symbols:** `src/farmbench/tools/registry/infrastructure.ts` `refuel_generator` (`capacityL =
AUTOMATION_ASSET_PROFILES.generator_auto_transfer.fuelReserveL ?? GENERATOR_REGISTRATION_FUEL_L`).

**Reality:** the cap is always 200 L. A generator-only farm starts with 100 L but may refuel to
200 L; a farm with both starts at 300 L and can never be refilled above 200 L. There is no
single authority for installed fuel capacity, so fuel can exceed or under-record the physical
basis.

**Fix:** derive `capacityL` from installed sources:
`AUTOMATION_ASSET_PROFILES.generator_auto_transfer.fuelReserveL × switchCount +
GENERATOR_REGISTRATION_FUEL_L × generatorAssetCount` (and allow existing fuel above that only
by not clamping downward). Use the same helper in `get_power_status` and the reserve alert.
**Positive regression:** a generator-only farm registers 100 L and `refuel_generator` fills to
100 L (then `TANK_FULL`); a farm with both reports 300 L.
**Negative regression:** a switch-only farm still caps at 200 L; a full tank still returns
`TANK_FULL`.

---

## F-GEN-11 — Low — Infrastructure flood protection ignores the expiry helper

**Symbols:** `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure`;
`#floodProtectionActive`.

**Reality:** the machine and structure branches call `floodProtectionActive` with `throughDay` /
`stampedYearIndex`, clearing protection once it expires. The infrastructure asset branch only
checks `asset.floodProtected === true`, so `floodProtectedThroughDay` and
`floodProtectedYearIndex` are ignored; an old protection stamp is consumed on the next flood
night regardless of the window.

**Fix:** replace the asset check with
`floodProtectionActive({protectedFlag: asset.floodProtected === true,
throughDay: asset.floodProtectedThroughDay, stampedYearIndex: asset.floodProtectedYearIndex,
yearIndex: clock.yearIndex, day: clock.day})` and clear the stamp appropriately afterward.
**Positive regression:** a generator protected through day 105 is damaged by a flood on day 110;
one protected through day 120 is safe on day 110.
**Negative regression:** an unprotected generator is still damaged once per flood event id.

---

## F-GEN-12 — Medium — Failed generator blocks pasture assignment

**Symbols:** `src/farmbench/engine/housing.ts#validatePastureAssignment` calls
`failedInfrastructureKinds(state, fieldId)` without filtering; callers in
`tools/registry/field-work.ts`, `leases.ts` and `housing.ts`.

**Reality:** `failedInfrastructureKinds` returns every failed asset whose `fieldId` matches or is
undefined. A farm-wide generator has `fieldId: undefined`, so a failed generator returns
`PASTURE_ASSET_FAILED` for every field's pasture assignment, even though pasture has no generator
dependency. The intended gate is fences/gates (per `lat.md/land-water.md`).

**Fix:** filter to `fence`/`gate` in `validatePastureAssignment` (or add a `kinds` parameter to
`failedInfrastructureKinds` and pass `['fence','gate']`), leaving the existing well/pump check in
`assertIrrigationOrderGates` unchanged.
**Positive regression:** a failed generator no longer blocks `assign_pasture`; a failed gate still
does, with `PASTURE_ASSET_FAILED` and `repair_infrastructure_asset`.
**Negative regression:** a failed gate/fence still blocks the same field; a failed well/pump still
blocks irrigation.

---

## F-GEN-13 — Low — Storm damage notice omits damaged asset ids

**Symbols:** `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`
(`damagedAssetIds` returned in the result but not written into the notice); notice
`STRUCTURE_STORM_DAMAGE`.

**Reality:** the notice message reports only `damagedIds.length` and `damagedAssetIds.length`, not
the ids. The observation's asset rows still show the lowered condition, so this is not hidden, but
an agent must scan the inventory to find the generator.

**Fix:** include `damagedAssetIds` (bounded/summarised) in the notice data and message, matching
the `failedAssetIds` shape used by infrastructure failure notices.
**Positive regression:** the notice for a storm that hits a generator includes its id and the
repair tool.
**Negative regression:** a storm with no exposed assets emits no notice and does not alter state.

---

## Historical findings re-check

| Prior ID | Current status |
|---|---|
| F-G1 (`register_infrastructure_asset` generator installs capacity/fuel) | resolved — `infrastructure.ts` imports and calls `installGenerator(..., 20, 100, {grantAutoTransfer:false})` at condition 100 |
| F-01 (construct work orders bound by assetId) | resolved — `createOperationWorkOrder` writes `construct_infrastructure`; `repair_infrastructure_asset` requires a complete bound order |
| F-02 (storm damage assetIds) | resolved — `events.ts` passes `exposedInfrastructureAssetIds` into `applyStructureWeatherDamage` |
| F-03 (failed-asset field block discloses ids/kinds + repair tool; due notice suppression; NAV helpers agree) | resolved for drainage assets — `infrastructureFieldGate`, `lastDueNoticeYearIndex`, `infrastructureAssetNavValueCents`; the generator itself gates power, not field work |
| F-05 (`protect_flood_assets` accepts asset ids) | resolved — handler accepts known infrastructure asset ids and `protectAssetsFromFlood` stamps them |
| New candidate (not previously recorded) | F-GEN-01..F-GEN-13 above |

## Non-findings checked and cleared

- `GENERATOR_REGISTRATION_KW` / `GENERATOR_REGISTRATION_FUEL_L` are published and consumed by
  registration and `sellAutomationAsset`.
- The 0.05 L/kW-night burn and 2-night low reserve are live (`GENERATOR_BURN_L_PER_KW_NIGHT`,
  `GENERATOR_LOW_RESERVE_NIGHTS`, `lowGeneratorReserveAlert`).
- Generator registration is bounded (100 assets), unique, field-validated, and cannot forge `dueDay`.
- `assertStateInvariants` includes `assertInfrastructureState` and `assertPowerAvailabilityParity`.
- `structureProvidesService`/`failedStorageSpoilageFactor` are correctly scoped and do not pretend
  to consume generator condition; the real consumer is `generatorInfrastructureFactor` →
  `powerAvailable` → automation/security.

---

## Implementation status

Updated 2027-01-02. All 13 findings are **Implemented and verified**.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-GEN-01 | High | Implemented and verified | `src/farmbench/engine/infrastructure-service.ts` `infrastructureDueOrigin` (prior tree fix), `infrastructureDaysUntilDue` | `tests/unit/r45-agent3-due-date.test.ts`; `tests/unit/generator-entity-readiness.test.ts` F-GEN-01 |
| F-GEN-02 | High | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts` `finalizeInfrastructureMutation` (new) wraps `applyInfrastructureServiceDerates` + `applyPowerAvailabilityBucket`; every mutation return uses it; `dispose_infrastructure_asset` wraps `applyPowerAvailabilityBucket` | `tests/unit/generator-entity-readiness.test.ts` F-GEN-02 (bucket enabled, repair during outage, `assertInfrastructureState` parity) |
| F-GEN-03 | Medium | Implemented and verified | `INFRASTRUCTURE_MONTHLY_WEAR_PCT` + 30-day wear pass in `advanceInfrastructureNight` (prior tree fix) | `tests/unit/generator-entity-readiness.test.ts` F-GEN-03 |
| F-GEN-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/infrastructure.ts` `dispose_infrastructure_asset` rebuilds `extendedSystems.power` (kw/fuel/autoTransfer) from remaining generators and transfer switches; `AUTOMATION_ASSET_PROFILES` import | `tests/unit/generator-entity-readiness.test.ts` F-GEN-04 |
| F-GEN-05 | Medium | Implemented and verified | `src/farmbench/engine/power-system.ts` `PowerUnavailableReason` adds `generator_failed`/`repair_infrastructure_asset`/`failedGeneratorAssetIds`; `powerUnavailableReason` checks a failed generator first; `powerLoadSheddingPolicy` names the live recovery tool | `tests/unit/generator-entity-readiness.test.ts` F-GEN-05 |
| F-GEN-06 | Medium | Implemented and verified | `src/farmbench/engine/power-system.ts` `generatorInfrastructureFactor` now proportional `(condition−20)/80` between the failure floor and 100 (best healthy source) | `tests/unit/generator-entity-readiness.test.ts` F-GEN-06 |
| F-GEN-07 | Low | Implemented and verified | `get_infrastructure_status` `daysUntilDue` uses `infrastructureDaysUntilDue` (prior tree fix) | `tests/unit/r45-agent3-due-date.test.ts`; `tests/unit/generator-entity-readiness.test.ts` F-GEN-07 |
| F-GEN-08 | Low | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts` `assertInfrastructureState` bounds inspection/failure/dust-sweep date pairs (safe int, day 1–365, year 0..clock.yearIndex) and `registeredYearIndex` | `tests/unit/generator-entity-readiness.test.ts` F-GEN-08 |
| F-GEN-09 | Low | Implemented and verified | `register_infrastructure_asset` returns `powerPrerequisite`; `get_infrastructure_status` exposes `transferSwitchReady`/`requiresTool`/`enablingTool: buy_automation` and `serviceAvailable` from `generatorUsable` | `tests/unit/generator-entity-readiness.test.ts` F-GEN-09 |
| F-GEN-10 | Low | Implemented and verified | `refuel_generator` uses `generatorReserveCapacityL` (prior tree fix) | `tests/unit/generator-entity-readiness.test.ts` F-GEN-10; `tests/unit/tools/infrastructure-registration.test.ts` |
| F-GEN-11 | Low | Implemented and verified | `applyFloodAssetExposure` uses `floodProtectionActive` for infrastructure assets (prior tree fix) | `tests/unit/generator-entity-readiness.test.ts` F-GEN-11 |
| F-GEN-12 | Medium | Implemented and verified | `validatePastureAssignment` filters to `fence`/`gate` (prior tree fix) | `tests/unit/generator-entity-readiness.test.ts` F-GEN-12 |
| F-GEN-13 | Low | Implemented and verified | `applyStructureWeatherDamage` notice includes `damagedAssetIds` and ids in the message; `NoticeState.damagedAssetIds` declaration | `tests/unit/generator-entity-readiness.test.ts` F-GEN-13 |

### Additional notes

- `tests/unit/final-assets-infrastructure.test.ts`'s synthetic `power` seam now carries
  `autoTransferSource: 'installed_generator'` so `generatorUsable` resolves the transfer capability
  (the test previously failed against the existing `generatorUsable` contract).
- `src/farmbench/engine/power-system.ts#powerLoadSheddingPolicy.enablingTools` is now a dynamic
  `readonly string[]` naming the live recovery tool rather than a fixed `refuel_generator` tuple.
- `lat.md/land-water.md` was updated to document the proportional factor, monthly wear, dispose power
  rebuild and recovery hint.
