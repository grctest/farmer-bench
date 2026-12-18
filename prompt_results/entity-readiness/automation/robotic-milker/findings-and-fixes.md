# Findings and fixes — robotic milker (`robotic_milker`)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority and a paired positive/negative regression scenario. Evidence is source-verified unless labelled otherwise. No finding claims runtime success.

| ID | Severity | Status | Title |
|---|---|---|---|
| RM-04 | High | Open | Robotic milker adds a full parlor crew reserve while separately reducing the overhead reserve |
| RM-05 | High | Open | Milking stamp is overwritten by the livestock Night tick once `milkingsToday` is defined; the asset still wears |
| RM-08 | High | Open | A serviced but unpowered robotic milker still satisfies the dairy collect gate and bypasses parlor labour |
| RM-02 | Medium | Open | Night effect is a milking stamp, not a milk-production change |
| RM-06 | Medium | Open | `set_automation` provider schema omits `assetId`/`asset_id` |
| RM-07 | Medium | Open | `buy_automation` provider schema omits `linkedId`; the purchase result omits the new asset id |
| RM-09 | Medium | Open | A worn-out robotic milker blocks collect with `buy_machine` instead of `service_automation` |
| RM-10 | Medium | Open | Rule herd scope does not scope an unlinked asset's effect; rule target species is unvalidated |
| RM-11 | Medium | Open | Last-execution observation is missing in `get_automation_status` and mismapped in `projectAutomationView` |
| RM-12 | Medium | Open | Buy/service/wear do not re-derive the opt-in power availability bucket; the parity invariant can reject the call |
| RM-13 | Medium | Open | `report_grid_outage` omits `days` from its schema and rejects the advertised `extend`/`cause` |
| RM-14 | Low | Open | Enabling-tool hints disagree across automation and power surfaces |
| RM-15 | Low | Open | Annual maintenance is charged only on day-1 Night and can post without cash |
| RM-16 | Low | Open | Condition is binary at the milking gate; 1% performs like 100% |
| RM-17 | Low | Open | 6 kW grid consumption is unpriced; only generator fuel is charged |
| RM-18 | Low | Open | `buy_automation` funds/cap rejections carry no enabling tool |
| RM-01 | Resolved | Closed | `set_milking` had no rule authority |
| RM-03 | Resolved | Closed/refuted | `autoMilking` stamped dry and zero-head herds and always reported work |

---

## RM-04

**Severity:** High  
**Title:** Robotic milker adds a full parlor crew reserve while separately reducing the overhead reserve.

**Claim.** A robot-only dairy pays the full parlor milking reserve *and* has the overhead reserve reduced by the profile's net 2.5 h/day, so the asset increases reserved crew hours.

**Evidence (source-verified).** `src/farmbench/engine/scheduler/capacity.ts#parlorHoursForState` skips a herd only when `parlor === undefined && assetForRule(state,'set_milking',herd.id) === undefined`; when a robot exists it adds `parlorMilkingHours(herd.head, herd.milkingsPerDay ?? 2)` exactly like a parlor. `PARLOR_HOURS_PER_40_COWS = 2.5` (`engine/machinery.ts`), so 40 cows at 2× reserve 5 h/day. Separately `capacity.ts#overheadReserveHoursForState` subtracts `automationLabourHoursForState(state).netHoursSavedPerDay` = 4 − 1.5 = 2.5 h/day. Net: +2.5 h/day reserved with the robot versus none. `parlorHoursForState` is consumed by `capacity.ts#crewHoursAfterReserves` and by `get_action_capacity` (`tools/registry/scheduler.ts`), so it reduces real schedulable slots.

**Fix.** `src/farmbench/engine/scheduler/capacity.ts#parlorHoursForState`: when the herd's only milking equipment is a robotic milker, reserve the profile's `labourHoursStillRequiredPerDay` (1.5 h) or let `automationLabourHoursForState` be the single labour authority, instead of `parlorMilkingHours`. Keep the parlor formula for a real parlor. Do not subtract the same saving twice in `#overheadReserveHoursForState`.

**Regression scenarios.**
- Positive: 40 dairy cows + one serviced robotic milker + no parlor → parlor reserve ≤ 1.5 h/day (or 0), and `get_action_capacity` crew hours are not lower than the no-robot case.
- Negative: 40 cows + a real milking parlor (no robot) → the 5 h/day parlor reserve and parlor wage path are unchanged; robot + parlor does not double-count.

---

## RM-05

**Severity:** High  
**Title:** Milking stamp is overwritten by the livestock Night tick once `milkingsToday` is defined; the asset still wears.

**Claim.** After the herd's first dairy collect, `milkingsToday` is permanently defined (reset to 0, never deleted), so the livestock Night tick recomputes `missed` from `milkings - sessionsDone` and discards the robot's `missedMilkings: 0` stamp. The robot still reports `didWork` and wears.

**Evidence (source-verified).** `automation-effects.ts#autoMilking` stamps only `missedMilkings`, `lastMilkDay`, `lastMilkYear`. `livestock-tick.ts` (Night dairy block) prefers the `milkingsToday !== undefined` branch and recomputes `missed`; the final herd patch writes `milkingsToday: 0` rather than deleting it. `registry-livestock.ts` collect sets `milkingsToday` and `lastMilkingOrdinal`. Scheduler runs before livestock in `tick.ts#CANONICAL_SYSTEM_ORDER`, so the stamp happens first and is overwritten in the same tick. `automation.ts#executeAutomationAsset` calls `useAutomationAsset` based on the pre-tick effect state, so wear and the 1.5 h labour charge survive.

**Fix.** In `src/farmbench/engine/automation-effects.ts#autoMilking`, stamp `milkingsToday: herd.milkingsPerDay ?? 2` and `lastMilkingOrdinal: clock.yearIndex * 365 + clock.day` (same day-ordinal formula as `dayOrdinal`) with the existing fields. Alternatively make `livestock-tick.ts` treat a same-day `lastMilkDay` stamp as a completed herd-day before the `milkingsToday` branch.

**Regression scenarios.**
- Positive: herd with one collect today (1 of 2 sessions), robot executes at Night → persisted `missedMilkings` is 0 after the livestock tick and no 15% yield cut applies the next day.
- Negative: same herd without a robot → one session still yields `missed = 1`; dry/zero-head herds still produce no stamp and no wear.

---

## RM-08

**Severity:** High  
**Title:** A serviced but unpowered robotic milker still satisfies the dairy collect gate and bypasses parlor labour.

**Claim.** `collect` checks only that a serviced robot exists, never power. A robot in a grid outage with no usable generator is refused at Night but still lets the agent collect milk without a parlor, worker or milking hours.

**Evidence (source-verified).** `registry-livestock.ts` collect: `hasRobot = assetForRule(state,'set_milking',herd.id) !== undefined`, and `assetForRule` (`automation-assets.ts`) filters only `conditionPct > 0`. The file contains no `powerAvailable`/`automationLoad` reference. `power-system.ts#powerAvailable` is the authority used by the Night loop, where the same asset records `power_unavailable`.

**Fix.** In `src/farmbench/tools/livestock/registry-livestock.ts` collect, require `powerAvailable(state)` for the robot branch (or fall back to the parlor/worker requirement when unpowered), rejecting with a specific code and `enablingTool: 'refuel_generator'` / `'report_grid_outage'`.

**Regression scenarios.**
- Positive: grid up (or generator with fuel ≥ load) + serviced robot → collect succeeds with the robot path.
- Negative: grid down, no generator (or generator below 6 kW) → collect is refused with a power prerequisite and no milk lot, even though the robot is serviced.

---

## RM-02

**Severity:** Medium  
**Title:** Night effect is a milking stamp, not a milk-production change.

**Claim.** The robot completes a clock stamp but creates no milk lot, no product units and no tank/quality update; milk is produced by the herd tick and minted only by `collect`.

**Evidence (source-verified).** `automation-effects.ts#autoMilking`; `operations.ts#get_automation_status` discloses `milkingEffect: 'stamp-only: missedMilkings/lastMilkDay; call collect for a graded milk lot...'`; `dairy-operations.ts#dailyMilkKg`; the collect path in `registry-livestock.ts`.

**Fix.** Decide the intended contract. Either (a) make `autoMilking` feed the milk authority (stamp `milkingsToday`/`lastMilkingOrdinal` as in RM-05 and, if intended, advance the dairy settlement), or (b) keep stamp-only and ensure no economics or documentation credits the robot with milk production. `src/farmbench/engine/automation-effects.ts#autoMilking` and `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES.robotic_milker` are the authorities.

**Regression scenarios.**
- Positive: after a robot Night, the herd's persisted milking completion is consumed by `collect` and the two agree.
- Negative: a dry herd still mints nothing and the robot does not wear.

---

## RM-06

**Severity:** Medium  
**Title:** `set_automation` provider schema omits `assetId`/`asset_id`.

**Claim.** The handler validates an exact asset binding, and the Night advisory tells the agent to use it, but the exported schema does not contain the key.

**Evidence (source-verified, static evaluation).** `operations.ts#set_automation` reads `stringArgAny(input,'assetId','asset_id')` and validates the asset. `exportToolSchemas()` for `set_automation` has no `assetId`/`asset_id`. `tools/registry.ts#fallbackInputSchema` + `#mutationToolArgKeys` narrow the generated keys from `input-schema-fallbacks.json`, whose `set_automation` row never included `assetId`. `automation.ts#runNightAutomations` advisory recommends `assetId`.

**Fix.** In `src/farmbench/tools/registry/operations.ts#set_automation`, declare an explicit `inputSchema: schemaWithExtraArgs('set_automation','operations',{ assetId:{type:'string'} })` (and keep the handler's `asset_id` alias via `TOOL_ARG_ALIASES`), or add `assetId` to the generated fallback surface and mention it in the description.

**Regression scenarios.**
- Positive: two serviced milkers on different herds → `set_automation` with `assetId` binds exactly one and the Night execution logs that asset.
- Negative: `assetId` of a non-`set_milking` asset is still rejected with `VALIDATION_ERROR` and the rule-kind mismatch data.

---

## RM-07

**Severity:** Medium  
**Title:** `buy_automation` provider schema omits `linkedId`; the purchase result omits the new asset id.

**Claim.** An agent cannot see that it may link a purchased miller to a herd, and after buying cannot address the asset by id without a separate status call.

**Evidence (source-verified, static evaluation).** `operations.ts#buy_automation` reads `stringArgAny(input,'linkedId')`; `exportToolSchemas()` for `buy_automation` has no `linkedId`/`linked_id`. The success payload contains cost, kind, capital, maintenance, kW and hours but no `assetId` (`buyAutomationAsset` returns only `costCents` and state).

**Fix.** Declare `linkedId` in the `buy_automation` schema (explicit `schemaWithExtraArgs` or fallback row) and return `assetId` (the freshly minted `AUTO-ASSET-<n>`) in `operations.ts#buy_automation`'s success data, sourced from the new asset in `result.state`.

**Regression scenarios.**
- Positive: buy a milker with `linkedId: H-001` → the asset row shows `linkedId: H-001`, and the returned id services successfully in the same phase.
- Negative: `linkedId` naming a layer herd still fails `SCALE_NOT_MET`; a duplicate purchase still fails non-destructively.

---

## RM-09

**Severity:** Medium  
**Title:** A worn-out robotic milker blocks collect with `buy_machine` instead of `service_automation`.

**Claim.** When the robot's condition reaches 0, the collect gate falls through to the parlor requirement and tells the agent to buy a 9,000,000¢ parlor rather than service the robot for at most 900,000¢.

**Evidence (source-verified).** `registry-livestock.ts` collect gate; `automation-assets.ts#assetForRule` filters `conditionPct > 0`; `service_automation` exists and the condition alert already names it.

**Fix.** In the collect equipment gate, if `assetsForRuleKind(state,'set_milking').length > 0` but none is serviced, return `PREREQUISITE` with `prerequisite: 'robotic_milker'` and `enablingTool: 'service_automation'`; keep `buy_machine` only when no milker exists.

**Regression scenarios.**
- Positive: worn-out robot → rejection names `service_automation`; after service, collect succeeds.
- Negative: no robot at all → rejection still names `buy_machine` for the parlor.

---

## RM-10

**Severity:** Medium  
**Title:** Rule herd scope does not scope an unlinked asset's effect; rule target species is unvalidated.

**Claim.** A `set_milking` rule created with `herdId: H-001` can execute an unlinked milker whose effect stamps every dairy herd, because the effect scopes by `asset.linkedId`, not the rule target. A rule on a non-dairy herd is accepted and silently no-ops.

**Evidence (source-verified).** `automation.ts#runNightAutomations` uses `rule.herdId ?? rule.fieldId` only for `assetForRule` selection; `executeAutomationAsset` passes `asset.linkedId`; `automation-effects.ts#autoMilking` calls `scopedHerds(state, linkedId, ...)`. `operations.ts#set_automation` validates the herd exists but not its species.

**Fix.** Pass the effective scope into the effect (`executeAutomationAsset(..., rule.herdId)`) and have `autoMilking` scope by `rule.herdId ?? asset.linkedId`, or reject at `set_automation` when a rule's `herdId` does not match a linked asset. Validate `dairy_cow` for `set_milking` targets (or document that the rule target is selection-only).

**Regression scenarios.**
- Positive: rule on H-001 with an unlinked milker → only H-001 is stamped.
- Negative: a rule with no herd still applies farm-wide, and a rule on a layer herd is rejected with a species reason.

---

## RM-11

**Severity:** Medium  
**Title:** Last-execution observation is missing in `get_automation_status` and mismapped in `projectAutomationView`.

**Claim.** A successful robot run is invisible on the asset card; only failures appear. The status tool has no last-execution field at all.

**Evidence (source-verified).** `observe-views.ts#projectAutomationView` matches `item.ruleId === \`asset:${asset.assetId}\``; `automation.ts#runNightAutomations` records rule-driven executions as `ruleId: rule.id`, and `asset:<id>` only for assets that did not run. `operations.ts#get_automation_status` returns no `lastAutomationNight` (only `get_power_status` does).

**Fix.** Add `assetId` to `AutomationExecution` for rule-driven runs and match on it in `projectAutomationView`; add `lastNight: state.extendedSystems?.lastAutomationNight ?? null` to `get_automation_status`. Clear or date it on sale.

**Regression scenarios.**
- Positive: a powered, bound milker → the asset card shows `lastRun.applied = true` with the reason.
- Negative: an unbound asset still shows `no_enabled_rule`; a power-paused asset still shows `power_unavailable`.

---

## RM-12

**Severity:** Medium  
**Title:** Buy/service/wear do not re-derive the opt-in power availability bucket; the parity invariant can reject the call.

**Claim.** On runs with `enablePowerAvailabilityBucket`, changing installed load without re-deriving `power.availabilityFactor` makes `assertPowerAvailabilityParity` throw, so the dispatcher rejects the tool call with `INVARIANT_VIOLATION`.

**Evidence (source-verified).** `power-system.ts#applyPowerAvailabilityBucket` is called by `sellAutomationAsset`, `installGenerator`, `reportGridOutage` and Night, but not by the non-generator purchase, `serviceAutomationAsset` or `useAutomationAsset`. `invariants-extra.ts#assertPowerAvailabilityParity` (from `invariants.ts#assertStateInvariants`) requires equality; the dispatcher runs invariants after every mutation (`runner/dispatcher.ts#invokeToolCore`). `report_grid_outage` cannot fix it in-phase because `ALREADY_OUT` and `extend` is rejected (RM-13).

**Fix.** Call `applyPowerAvailabilityBucket` before returning from `buyAutomationAsset` (non-generator path), `serviceAutomationAsset` and `useAutomationAsset`, or centralise the re-derivation at the dispatcher's post-handler invariant point.

**Regression scenarios.**
- Positive: opt-in bucket run, grid down, generator capacity between old and new load → buying a milker succeeds and `availabilityFactor` equals the newly derived value.
- Negative: bucket disabled → state bytes are unchanged by the same purchase.

---

## RM-13

**Severity:** Medium  
**Title:** `report_grid_outage` omits `days` from its schema and rejects the advertised `extend`/`cause`.

**Claim.** The description advertises `extend=true`, but the boundary rejects it; `cause` is read by the handler but never accepted; `days` is not in the provider schema.

**Evidence (source-verified, static evaluation).** `operations.ts#report_grid_outage` reads `days`, `cause`, `extend`. Exported schema keys: `action, daysRemaining, dry_run, head_count, hiveCount, nightMove, payForSandbags, verb` (no `days`). In-process `validateToolArgs` returned `VALIDATION_ERROR: must NOT have additional properties` for `{action, days:3, extend:true}` and `{action, days:3, cause:'storm'}`.

**Fix.** Give `report_grid_outage` an explicit `inputSchema` with `days` (integer 1–30), `cause` (string) and `extend` (boolean), and ensure the validation schema admits them (declared schema + alias expansion, or add the keys to the validation vocabulary in `tools/registry.ts#VALIDATION_ARG_KEYS`).

**Regression scenarios.**
- Positive: `{action:'report_grid_outage', days:3}` and an `extend:true` call during an existing outage both succeed and preserve/extend the cause.
- Negative: `days:0` and `days:31` are rejected with a bounded-range issue and no state change.

---

## RM-14

**Severity:** Low  
**Title:** Enabling-tool hints disagree across automation and power surfaces.

**Claim.** The worn-out notice map says `buy_automation` while the live alert says `service_automation`; `POWER_UNAVAILABLE` notices carry no structured tool; `get_power_status` always points at export settlement.

**Evidence (source-verified).** `observe-alerts.ts#NOTICE_TOOL_BY_CODE` (`AUTOMATION_ASSET_WORN_OUT: 'buy_automation'`) vs `automation-assets.ts#automationAssetConditionAlerts` (`service_automation`); `automation.ts#appendAutomationNotice` power branches omit `enablingTool`; `operations.ts#get_power_status` top-level `enablingTool: 'settle_power_export'`.

**Fix.** Correct the map entry to `service_automation`; add a state-derived `enablingTool` to power-failure notices (`refuel_generator` when fuel is 0, `buy_automation` when backup capacity is short, `report_grid_outage` when the grid is down); make `get_power_status` choose its top-level tool from power state.

**Regression scenarios.**
- Positive: worn-out robot alert and notice both name `service_automation`; empty generator names `refuel_generator`.
- Negative: a healthy grid with metered export still names `settle_power_export`.

---

## RM-15

**Severity:** Low  
**Title:** Annual maintenance is charged only on day-1 Night and can post without cash.

**Claim.** An asset bought after day 1 pays no annual maintenance within a 365-day horizon, while one bought before day 1 Night pays a full year immediately; the posting is unconditional (`postLedgerEntry`) rather than cash-gated or accrued.

**Evidence (source-verified).** `automation-assets.ts#chargeAutomationAnnualMaintenance`: `if (clock.day !== 1) return state;` then debit `utilities` / credit `cash` for every due asset, stamped by `lastMaintenanceYearIndex`. No `payOrAccrue` or cash check.

**Fix.** Pro-rate the first year at purchase (or charge on the asset's anniversary) and route the charge through `payOrAccrue` or the obligations seam so insufficient cash becomes a payable instead of a silent negative balance.

**Regression scenarios.**
- Positive: mid-season purchase pays a pro-rated maintenance share; a day-1 purchase pays once, not twice at the year boundary.
- Negative: no automation assets → no maintenance posting.

---

## RM-16

**Severity:** Low  
**Title:** Condition is binary at the milking gate; 1% performs like 100%.

**Claim.** `assetForRule` only checks `conditionPct > 0`; the collect path, Night effect and milk quality do not degrade between 1% and 100%, so the only signal before wear-out is the service-due alert.

**Evidence (source-verified).** `automation-assets.ts#assetForRule`; `registry-livestock.ts` collect; `automation-effects.ts#autoMilking`.

**Fix.** Either consume condition in the milking effect/quality (e.g., scale the remaining milking completion or add an SCC uplift below the service threshold) or document the binary gate explicitly in the profile/status text.

**Regression scenarios.**
- Positive: a 1% robot produces a worse persisted outcome than a 100% robot on the same herd.
- Negative: a 100% robot is unchanged.

---

## RM-17

**Severity:** Low  
**Title:** 6 kW grid consumption is unpriced; only generator fuel is charged.

**Claim.** `POWER_BUY_CENTS_PER_KWH` exists but no consumer charges automation load while the grid is up, so running the milker (and the whole fleet) has no energy cost except during outages.

**Evidence (source-verified).** `power-system.ts#POWER_BUY_CENTS_PER_KWH` is used only in `catalogPowerPrices`; `installedAutomationLoadKw` feeds availability, reserve and export capacity, and `advancePowerNight` charges only generator fuel.

**Fix.** Either settle a grid energy charge from installed load × window hours at `POWER_BUY_CENTS_PER_KWH` in the power Night pass, or document the omission as a deliberate model simplification.

**Regression scenarios.**
- Positive: 6 kW × night hours posts a utility expense on a grid-up run.
- Negative: no power seam → no charge; outage with generator → the existing fuel posting, not both.

---

## RM-18

**Severity:** Low  
**Title:** `buy_automation` funds/cap rejections carry no enabling tool.

**Claim.** `INSUFFICIENT_FUNDS` and `RECORD_CAP_EXCEEDED` return data without an `enablingTool`, unlike the duplicate path.

**Evidence (source-verified).** `operations.ts#buy_automation` failure branch adds `enablingTool` only for `ALREADY_INSTALLED`.

**Fix.** Add `enablingTool: 'borrow_operating_line'` for `INSUFFICIENT_FUNDS` and `enablingTool: 'sell_automation'` for `RECORD_CAP_EXCEEDED`.

**Regression scenarios.**
- Positive: both rejections carry the hint and the hint tool exists in the registry.
- Negative: the rejection codes and unchanged state are preserved.

---

## RM-01

**Severity:** Resolved (historically High)  
**Title:** `set_milking` had no rule authority.

**Evidence (source-verified).** `advanced-systems-state.ts#AUTOMATION_RULE_KINDS` now contains `set_milking`; `operations.ts#set_automation` admits it; `automation.ts#runNightAutomations` executes it. Closed.

---

## RM-03

**Severity:** Resolved (historically Medium)  
**Title:** `autoMilking` stamped dry and zero-head herds and always reported work.

**Evidence (source-verified).** `automation-effects.ts#milkableDairyHerd` filters species, `head > 0` and `!dairyDryOffDue`; `#autoMilking` returns the input state and no notes when nothing changed, so no wear. Refuted in current source. The residual never-calved stamp and the RM-05 overwrite are tracked separately.
