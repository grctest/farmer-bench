# Findings and fixes - `security_camera`

17 findings: **0 Critical, 2 High, 7 Medium, 8 Low.** Every finding is
source-verified against the current tree; none is runtime-probed. Regression
scenarios are described as fixtures/assertions (no tests were run or added).

| ID | Severity | Stage | One-line |
|---|---|---|---|
| SC-01 | High | 3-5, 8, 12 | Deterrence ignores rule binding; binding only wears the camera |
| SC-03 | High | 8, 12 | Labour credit counts worn-out, unpowered and unbound cameras |
| SC-02 | Medium | 4 | Notice-only effect recorded as `applied: true` and worn |
| SC-04 | Medium | 5 | Camera deterrence is binary in condition |
| SC-05 | Medium | 2, 11 | A second linked camera is buyable and adds no deterrence |
| SC-06 | Medium | 3, 4, 11 | Worn camera's advisory names `buy_automation` (which refuses) |
| SC-07 | Medium | 5, 12 | Theft event ignores `annual_probability`; flat low severity |
| SC-08 | Medium | 12 | Deterrence ≤ 1,875¢/yr vs ≥ 30,000¢/yr maintenance |
| SC-09 | Low | 11 | `asset_id` snake_case read but not declared or aliased |
| SC-10 | Low | 2 | `buy_automation` accepts an unvalidated `linkedId` |
| SC-11 | Low | 2 | Day-1 purchase pays annual maintenance that Night |
| SC-12 | Low | 2 | Automation asset invariants are incomplete |
| SC-13 | Low | 7, 9 | Wrong enabling tool in power status; missing detail in status tools |
| SC-14 | Low | 9 | Camera worn threshold 20 vs the 10 service-due authority |
| SC-15 | Low | 9 | Automation desk `lastRun` misses rule-driven executions |
| SC-16 | Low | 7 | Selling the automation generator zeroes infrastructure capacity |
| SC-17 | Medium | 3 | `set_automation` provider schema omits `assetId` |

---

## SC-01 - Deterrence ignores rule binding; binding only wears the camera

**Severity:** High. **Stages:** 3, 4, 5, 8, 12.

**Statement.** The camera's real effect (theft deterrence) is produced by
`installedSecurityCameras` reading asset existence, condition > 0 and power -
never by `boundAssetIdsForRules`, the `security` rule or a Night execution.
Conversely, wear (`useAutomationAsset`) happens only for assets executed in the
Night loops, so binding a rule is the only way to wear the camera out while
adding nothing to the deterrence it is sold for. An unbound camera deters
permanently and keeps its full condition; a bound camera loses deterrence after
100 powered Nights until serviced.

**Evidence.**
`src/farmbench/engine/automation-assets.ts#installedSecurityCameras` (318-325)
filters on `kind`, `conditionPct > 0`, `powerAvailable` only;
`src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` (481-523) uses
`installedSecurityCameras(state) > 0`;
`src/farmbench/engine/automation.ts#executeAutomationAsset` (226-262) is the
only `useAutomationAsset` caller (258), reached from the rule loop (743-802) and
the bound-asset loop (807-845), which both require rule binding.

**Fix.** Make the deterrence authority read the executed/bound set rather than
raw existence: e.g. in `automation-assets.ts#installedSecurityCameras` accept
the bound asset ids (`boundAssetIdsForRules`) or filter to `assetForRule`-bound
cameras, and pass that set from `farm-security.ts#theftDeterrenceFactor`; or,
if deterrence is meant to be passive, make wear apply to every powered camera
in the asset pass and delete the claim that the rule drives the effect. Pick one
authority - do not keep both.

**Positive regression scenario.** Fixture: one powered camera, one enabled
`security` rule bound to it, a theft event. Assert the deterrence factor is
0.25 and the real loss is 625¢ on a low event. After 100 Nights assert condition
0 and factor 1 until `service_automation`.

**Negative regression scenario.** Fixture: one powered camera with no rule (or
a disabled rule). Assert the factor is 1 (no deterrence) and the loss is
2,500¢ - i.e. the passive bypass is gone - while the camera's condition stays
100.

---

## SC-03 - Labour credit counts worn-out, unpowered and unbound cameras

**Severity:** High. **Stages:** 8, 12.

**Statement.** `automationLabourHoursForState` sums `hoursSavedPerDay` over every
installed asset. It never checks condition, power or rule binding, so a camera
at condition 0 (no deterrence, cannot execute) still reduces the daily overhead
reserve by 0.1 h. This is the camera's only positive economic line and it is
paid for a dead asset.

**Evidence.**
`src/farmbench/engine/automation-assets.ts#automationLabourHoursForState`
(401-429) reduces over `assets` with no predicate;
`src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState`
(514-545) subtracts `netHoursSavedPerDay` from the reserve;
`src/farmbench/engine/automation.ts#chargeAutomationLabourNight` (271-314)
charges only still-required hours.

**Fix.** In `automationLabourHoursForState`, filter assets to
`conditionPct > 0` and, if the rule layer is authoritative, to
`boundAssetIdsForRules(state)`; keep `AUTOMATION_ASSET_PROFILES` as the numeric
authority. Publish the excluded count so status and capacity agree.

**Positive regression scenario.** Fixture: camera at condition 100, bound and
powered. Assert `netHoursSavedPerDay` is 0.1 and the overhead reserve is 0.1
lower than the same state without the asset.

**Negative regression scenario.** Fixture: camera at condition 0 (or unbound,
or during a no-backup outage). Assert `netHoursSavedPerDay` is 0 and the reserve
is unchanged.

---

## SC-02 - Notice-only effect recorded as `applied: true` and worn

**Severity:** Medium. **Stage:** 4.

**Statement.** The camera effect returns the input state unchanged with the
`AUTOMATION_SECURITY_MONITORED` note. `executeAutomationAsset` overrides the
no-op classification for that note when powered, so the execution log records
`applied: true` and the asset wears - even though `AUTOMATION_ASSET_EFFECTS`
publishes `notice_only` and no state changed besides wear. The agent cannot
distinguish "the camera did work" from "the camera was noticed".

**Evidence.** `src/farmbench/engine/automation.ts#executeAutomationAsset`
(247-261), `NO_OP_EFFECT_CODES` includes `AUTOMATION_SECURITY_MONITORED`
(162); `src/farmbench/engine/automation-effects.ts#applyAutomationEffect`
(1024-1034); `automation-assets.ts#AUTOMATION_ASSET_EFFECTS` (708-720).

**Fix.** In `automation.ts#executeAutomationAsset`, do not treat
`AUTOMATION_SECURITY_MONITORED` as work: wear only when
`effect.state !== state`, or record a distinct `reason: 'monitored'` with
`applied: false` and wear under an explicit `monitoring` policy. Keep the
notice.

**Positive regression scenario.** Fixture: bound, powered camera. Assert the
execution record has `applied: false` (or the new explicit reason) while the
theft factor is still 0.25, and assert exactly one wear point if the monitoring
policy says wear.

**Negative regression scenario.** Fixture: unpowered camera. Assert no
execution record claims success and no wear is booked.

---

## SC-04 - Camera deterrence is binary in condition

**Severity:** Medium. **Stage:** 5.

**Statement.** Any camera with condition > 0 contributes the full
`CAMERA_LOSS_SHARE = 0.25`; a 1%-condition camera deters exactly as much as a
100% one. Security controls, by contrast, scale their coverage by
`conditionPct / 100`. Multiple cameras are also flat: the share is a boolean.

**Evidence.** `automation-assets.ts#installedSecurityCameras` (318-325) and
`farm-security.ts#theftDeterrenceFactor` (485, 503).

**Fix.** In `installedSecurityCameras`, return the aggregate condition-scaled
share, e.g. for each powered camera `1 - (1 - CAMERA_LOSS_SHARE) × condition/100`
and combine cameras multiplicatively with diminishing returns, then use that
value in `theftDeterrenceFactor` instead of the boolean. Keep the 0.05 clamp.

**Positive regression scenario.** Fixture: one powered camera at condition 100.
Assert factor 0.25; at condition 50 assert a factor strictly between 0.25 and 1
(e.g. 0.625 with the formula above).

**Negative regression scenario.** Fixture: camera at condition 0. Assert factor
1 (no deterrence) and no NaN.

---

## SC-05 - A second linked camera is buyable and adds no deterrence

**Severity:** Medium. **Stages:** 2, 11.

**Statement.** The duplicate check is
`asset.kind === kind && (linkedId === undefined || asset.linkedId === undefined ? true : asset.linkedId === linkedId)`.
For a camera with `linkedId` set to a different id than the existing camera's,
it returns false, so a second 400,000¢ camera is installed. Deterrence stays a
boolean, so the second camera adds nothing but load (1.0 kW total) and a second
maintenance charge.

**Evidence.** `automation-assets.ts#buyAutomationAsset` (162-169);
`installedSecurityCameras` (318-325); `theftDeterrenceFactor` (485).

**Fix.** In `buyAutomationAsset`, make the duplicate key explicit per kind:
refuse a second unit for kinds whose profile has no meaningful `linkedId`
(camera, generator), e.g. `const duplicate = assets.some(a => a.kind === kind && (linkedId === undefined || a.linkedId === undefined || a.linkedId === linkedId));`
or add a `onePerFarm: true` profile flag. If multiple cameras are intended, fix
SC-04 so they aggregate.

**Positive regression scenario.** Fixture: camera AUTO-ASSET-1 linked to F-1.
Call `buy_automation {assetKind: 'security_camera', linkedId: 'F-2'}`. Assert
`PRECONDITION_FAILED` with reason `ALREADY_INSTALLED` and unchanged cash.

**Negative regression scenario.** Fixture: camera and generator. Assert both
purchases succeed (different kinds) and two cameras linked to the same id are
still refused.

---

## SC-06 - Worn camera's advisory names `buy_automation` (which refuses)

**Severity:** Medium. **Stages:** 3, 4, 11.

**Statement.** When a `security` rule exists and the camera is worn out,
`assetsForRuleKind` returns nothing (condition filter), so the advisory says
"Buy and service the matching asset with `buy_automation`". `buy_automation`
then refuses the duplicate with `PRECONDITION_FAILED` and points at
`get_automation_status`. The same Night's asset pass logs `no_enabled_rule`,
which is false - a rule is enabled; the asset is worn. The advisory notice also
carries no `enablingTool` field. `NOTICE_TOOL_BY_CODE` maps
`AUTOMATION_ASSET_WORN_OUT` to `buy_automation` as well.

**Evidence.** `automation.ts#runNightAutomations` (749-766, 807-818);
`observe-alerts.ts#NOTICE_TOOL_BY_CODE` (4416-4417);
`operations.ts#buyAutomation` (745-760).

**Fix.** In the advisory branch, if a same-kind asset exists at condition 0,
name `service_automation` (with `enablingTool: 'service_automation'`) instead of
`buy_automation`; change the asset-pass reason to `asset_worn_out` when a
bound asset is excluded for condition; change
`NOTICE_TOOL_BY_CODE.AUTOMATION_ASSET_WORN_OUT` to `service_automation`.

**Positive regression scenario.** Fixture: camera at condition 0, enabled
`security` rule. Assert the advisory has `enablingTool: 'service_automation'`,
no `no_enabled_rule` row, and that `service_automation` restores condition 100.

**Negative regression scenario.** Fixture: rule with no camera at all. Assert
the advisory still names `buy_automation`.

---

## SC-07 - Theft event ignores `annual_probability`; flat low severity

**Severity:** Medium. **Stages:** 5, 12.

**Statement.** Unlike every other catalog event, `theft` is triggered when
`annualProbability > 0 && clock.phase === 'night' && clock.day === theftDay`
with no random draw. On standard difficulty (`shockFrequencyMultiplier = 1`,
`annual_probability = 0.05`) theft therefore fires **every** crop year on a
seeded day, and the catalog severity is fixed at `low` (2,500¢). The camera's
whole deterrence value is priced off that one small event.

**Evidence.** `src/farmbench/engine/events.ts#createEventSystem` (774-814,
especially 784-801); `catalog/data/events/events.json` theft row
(`annual_probability: 0.05`, `severity: low`);
`src/farmbench/engine/finance/transfers-night.ts#theftNight` (204-216).

**Fix.** In `events.ts#createEventSystem`, gate theft with the same seeded
probability as the other events (or a yearly Bernoulli on the `events` stream)
instead of `annualProbability > 0`; and in `transfers-night.ts#theftNight`,
price the loss from the inventory/cash actually at risk or from the event's
severity band rather than a fixed 2,500¢ for every theft.

**Positive regression scenario.** Fixture: a seed/year whose theft draw misses.
Assert no theft event and no theft posting for that year, and that installing a
camera changes nothing.

**Negative regression scenario.** Fixture: the theft day is reached. Assert
exactly one event and one once-keyed posting, and that the camera cuts the loss
to 25% (before controls).

---

## SC-08 - Deterrence ≤ 1,875¢/yr vs ≥ 30,000¢/yr maintenance

**Severity:** Medium. **Stage:** 12.

**Statement.** At the maximum modelled theft base (low severity 2,500¢) the
camera saves at most 1,875¢/yr. The asset costs 400,000¢ up front, 30,000¢/yr in
maintenance and up to 30,000¢ per 100-Night service cycle (90,000¢ in a bound
year). Even a high-severity theft would save only 18,750¢. Only the capacity
credit (65,700¢/yr equivalent, not cash) can approach the carrying cost, and it
is currently mispaid (SC-03). The camera is a capital store, not a profit asset.

**Evidence.** `automation-profiles.ts#AUTOMATION_ASSET_PROFILES.security_camera`
(154-164); `farm-security.ts#CAMERA_LOSS_SHARE` (63);
`transfers-night.ts#theftNight` (204-211);
`automation-assets.ts#automationRepairCostCents` (170-180).

**Fix.** This is an economics-authority fix, not a seed tweak: give the camera a
larger real loss to deter (price theft from inventory/fuel at risk in
`theftNight`), or lower its capital/maintenance in the profile, and document
the payback. Do not raise `CAMERA_LOSS_SHARE` alone - the base is the problem.

**Positive regression scenario.** A documented basis where
`theft-deterrence savings + labour-capacity value ≥ annual maintenance +
amortised repairs` over 365 days; assert the computed figure.

**Negative regression scenario.** The same seed without a camera must lose no
more than the modelled deterrence delta (i.e. the counterfactual is consistent
and not seed-dependent).

---

## SC-09 - `asset_id` snake_case read but not declared or aliased

**Severity:** Low. **Stage:** 11.

**Statement.** Several automation handlers read `asset_id` as a fallback
(`service_automation`, `sell_automation`, `set_automation`), but `asset_id` is
not in `TOOL_ARG_ALIASES` and not in the declared schemas. A caller sending it
is rejected at the boundary (`VALIDATION_ERROR`), so the fallback is dead code.
(`service_automation`'s handler does not even read it.)

**Evidence.** `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` (270-347,
no `asset_id`); `operations.ts` handlers at 828, 779, 495.

**Fix.** Add `asset_id: 'assetId'` to `TOOL_ARG_ALIASES` (then the alias-expanded
schemas admit it), or delete the `asset_id` fallbacks. Do one, not both.

**Positive regression scenario.** `{action: 'sell_automation', asset_id:
'AUTO-ASSET-1'}` normalizes to `assetId` and dispatches.

**Negative regression scenario.** An unrelated unknown key is still rejected.

---

## SC-10 - `buy_automation` accepts an unvalidated `linkedId`

**Severity:** Low. **Stage:** 2.

**Statement.** `buyAutomationAsset` stores any string `linkedId` without
checking it against persisted herds/fields. A camera (which ignores `linkedId`
in its effect) can be linked to a nonexistent id, and an auto_feeder can be
linked to a herd that does not exist.

**Evidence.** `automation-assets.ts#buyAutomationAsset` (150-157, 184-191);
contrast `operations.ts#setAutomation` (477-494), which validates.

**Fix.** In `buyAutomationAsset` (or the tool handler), validate `linkedId`
against `state.livestock`/`state.fields` when supplied, returning `UNKNOWN_ID`;
or refuse `linkedId` for kinds whose effect does not read it.

**Positive regression scenario.** `buy_automation {assetKind: 'security_camera',
linkedId: 'H-404'}` → `UNKNOWN_ID`, cash unchanged.

**Negative regression scenario.** A valid herd id for `auto_feeder` still
installs.

---

## SC-11 - Day-1 purchase pays annual maintenance that Night

**Severity:** Low. **Stage:** 2.

**Statement.** `chargeAutomationAnnualMaintenance` charges every asset whose
`lastMaintenanceYearIndex !== clock.yearIndex` on Night of day 1. A camera
bought on day 1 has no stamp, so it is charged 30,000¢ the same day as its
400,000¢ purchase.

**Evidence.** `automation-assets.ts#chargeAutomationAnnualMaintenance`
(435-493); `buyAutomationAsset` (184-191) does not stamp the year.

**Fix.** Skip assets whose `installedYearIndex === clock.yearIndex && installedDay
=== clock.day` (or stamp `lastMaintenanceYearIndex` at purchase), or prorate.

**Positive regression scenario.** Buy on day 1: assert no maintenance posting that Night and one on the next year's day 1.

**Negative regression scenario.** An asset held from the prior year is still charged on day 1.

---

## SC-12 - Automation asset invariants are incomplete

**Severity:** Low. **Stage:** 2.

**Statement.** `assertLeverageState` checks the cap, known kind and condition
bounds, but not unique asset ids, `installedDay` in 1..365, non-negative
`installedYearIndex`, or a sane `lastMaintenanceYearIndex`. A corrupted or
replayed state with duplicate ids or an impossible date passes the hub.

**Evidence.** `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState`
(350-366); `AutomationAssetState` (automation-assets.ts:36-50).

**Fix.** Extend `assertLeverageState` with a `Set` of ids, date bounds, and
`lastMaintenanceYearIndex` (safe integer, ≥ installedYearIndex when present).

**Positive regression scenario.** A fixture with two assets sharing
`AUTO-ASSET-1` throws at the next tick boundary.

**Negative regression scenario.** A valid two-asset state with ids 1 and 3 (2 sold) passes.

---

## SC-13 - Wrong enabling tool in power status; missing status detail

**Severity:** Low. **Stages:** 7, 9.

**Statement.** `get_power_status` always returns `enablingTool:
'settle_power_export'`, even during a grid outage with an empty generator tank
where the real next tools are `refuel_generator`/`buy_automation`. It also omits
`pausedAutomation` (only the observation view lists it).
`get_automation_status` omits per-asset `ruleBound` and last Night run, both of
which the observation view publishes.

**Evidence.** `operations.ts#getPowerStatus` (1030-1039);
`operations.ts#getAutomationStatus` (899-925);
`observe-views.ts#projectAutomationView` (2729-2755);
`power-system.ts#powerLoadSheddingPolicy` (770-785) already publishes
`['get_power_status','refuel_generator']`.

**Fix.** In `getPowerStatus`, derive `enablingTool` from state: `refuel_generator`
when `!powerAvailable && generatorKw > 0`, `buy_automation` when no generator
exists and the grid is down, else `settle_power_export`; add `pausedAutomation:
pausedAutomationAssetsForState(state)`. In `getAutomationStatus`, add
`ruleBound` and `lastRun` per asset from the same helpers.

**Positive regression scenario.** Outage with an empty tank: assert
`enablingTool === 'refuel_generator'` and the camera appears in
`pausedAutomation`.

**Negative regression scenario.** Normal powered state: assert
`enablingTool === 'settle_power_export'`.

---

## SC-14 - Camera worn threshold 20 vs the 10 service-due authority

**Severity:** Low. **Stage:** 9.

**Statement.** The observation's v6 security view flags cameras at
`conditionPct <= 20` as worn and sets `coverageLost`, while the service-due
authority is `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` and deterrence is lost
only at 0. The card can say coverage is lost while the status tool says no
service is due.

**Evidence.** `src/farmbench/engine/observe.ts#v6ObservationViews` (253-265);
`automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT` (622).

**Fix.** Import the constant in `observe.ts` and derive `wornCameraCount` from
`conditionPct <= AUTOMATION_SERVICE_DUE_CONDITION_PCT`; rename `coverageLost`
to `serviceDue` or base it on condition 0.

**Positive regression scenario.** Camera at 15: assert not counted as worn and
no coverage-lost flag.

**Negative regression scenario.** Camera at 5: assert counted and flagged.

---

## SC-15 - Automation desk `lastRun` misses rule-driven executions

**Severity:** Low. **Stage:** 9.

**Statement.** `projectAutomationView` matches an execution by
`ruleId === 'asset:' + assetId`. When a camera executes through a rule, the log
row carries the rule id (`AUTO-security`), so the desk shows `lastRun: null`
even though the camera ran. The `get_power_status.lastNightExecutions` log has
the truth.

**Evidence.** `src/farmbench/engine/observe-views.ts#projectAutomationView`
(2732-2755); `automation.ts#runNightAutomations` (797-802, 839-844).

**Fix.** Add `assetId` to `AutomationExecution` and match on it (falling back to
the `asset:` id), or match both `asset:<id>` and any rule id bound to the asset.

**Positive regression scenario.** Bound camera executed: assert the desk row
has `lastRun.applied` matching the log.

**Negative regression scenario.** Unbound camera: assert `lastRun` is null or
`no_enabled_rule`.

---

## SC-16 - Selling the automation generator zeroes infrastructure capacity

**Severity:** Low (power-adjacent). **Stage:** 7.

**Statement.** `sellAutomationAsset` sets `generatorKw: 0`, `generatorFuelL: 0`,
`autoTransfer: false` whenever a `generator_auto_transfer` asset is sold.
`installGenerator` adds capacity cumulatively, and `register_infrastructure_asset
{kind: 'generator'}` also calls it with 20 kW/100 L. Selling the automation
generator therefore destroys capacity that came from the infrastructure
generator, and the camera's power gate can flip to unavailable.

**Evidence.** `automation-assets.ts#sellAutomationAsset` (585-617);
`power-system.ts#installGenerator` (477-521);
`tools/registry/infrastructure.ts` (229-236).

**Fix.** Record the kW/fuel the automation asset installed (on `PowerState` or
the asset) and subtract only that on sale, or recompute capacity from remaining
generator sources. Do not zero the seam.

**Positive regression scenario.** Infrastructure generator 20 kW plus automation generator: sell the automation one, assert `generatorKw` stays 20 and `powerAvailable` stays true during an outage.

**Negative regression scenario.** Only the automation generator exists: sell it, assert capacity, fuel and autoTransfer clear.

---

## SC-17 - `set_automation` provider schema omits `assetId`

**Severity:** Medium. **Stage:** 3.

**Statement.** `assetId` is the only exact-binding key for a `security` rule
(needed when a camera and a generator coexist), and the Night advisory
explicitly says "Call set_automation with assetId". But `set_automation` has no
hand-written schema; `mutationToolArgKeys` keeps only keys whose words appear in
the description/name/action, and the description never mentions an asset. The
exported schema therefore omits `assetId` (and `kind`), while dispatch
validation (the broad closed operations schema) accepts it. The Exposed gate is
violated: the provider cannot see the documented binding key.

**Evidence.** `src/farmbench/tools/registry/operations.ts#setAutomation`
(420-555); `src/farmbench/tools/registry.ts#mutationToolArgKeys` (391-413),
`#fallbackInputSchema` (434-465); `automation.ts` advisory (756-766).

**Fix.** Give `set_automation` an explicit
`schemaWithExtraArgs('set_automation', 'operations', { assetId: { type:
'string' }, triggerPct: { type: 'number' }, amount: { type: 'number' } })`, or
at minimum mention asset binding in the tool description so
`mutationToolArgKeys` keeps `assetId`.

**Positive regression scenario.** The exported `set_automation` schema
includes `assetId`; a bound camera + generator fixture executes exactly the
bound camera.

**Negative regression scenario.** `assetId` naming a nonexistent asset still
returns `UNKNOWN_ID`.

---

## Refuted claims

- **"`automationServiceObservation` / `automationAssetConditionAlerts` /
  `lowGeneratorReserveAlert` have test-only callers."** Refuted from source:
  live callers are `operations.ts:917-918` and `:1017`,
  `observe-views.ts:2707`, `:5035` and `:5080`.
- **"C-F1: camera condition never decays."** Resolved per the current tree:
  `automation.ts:258` wears a powered, rule-bound camera and `assetForRule`
  stops returning a worn asset. The unbound camera still never wears (SC-01).

## Non-findings (checked, no defect)

- No shadow or duplicate registration of `security_camera`, `security_camera`
  tools or the automation handlers.
- The purchase, sale and NAV buckets agree: one balanced ledger entry each,
  and the automation bucket is not double-counted with machinery, structures
  or the equipment ledger account.
- Caller-supplied prices/condition/coverage are not honoured anywhere on the
  camera path.
- Repair cost is exactly `round(30,000 × (100 − condition)/100)`, capped at
  30,000.
- `assertLeverageState` keeps condition in 0..100 and the list ≤ 20.
