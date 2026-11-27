# Findings and fixes — Night-asset-effects farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. Probe commands and full result summaries are in [README.md](README.md#probe-setup).

The two seams the prompt suspected (unpowered/under-serviced assets applying effects, and double-charged wear) are **not** present: P2/E/F show power truly stops effects and wear, P3 D shows zero-condition assets stop, and P5 measured `maxWearInOneNight:1` across 1460 ticks. The findings below are the real, adjacent defects.

---

## F1 — Critical: two same-kind assets crash the Night tick

**File/symbol:** `src/farmbench/engine/automation.ts#applyAssetEffect:43` builds effect-notice ids as `NOTICE-AUTO-EFFECT-${clock.yearIndex}-${clock.day}-${kind}-${note.code}` — no asset identity. `applyAssetEffect` is called once per installed asset from the continuous loop (`:271`) and from the rule path (`:243`).

**Live-caller chain:** `applyAssetEffect:35` ← `runNightAutomations:243,271` ← `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem.run:989-996` (night-only at `:990`) ← `src/farmbench/engine/tick.ts#runTick:91-96` (invariant gate) ← `src/farmbench/engine/facade.ts#endPhase` / `src/farmbench/runner/dispatcher.ts#advanceSessionPhase`; `assertStateInvariants` rejects duplicate notice ids at `src/farmbench/engine/state/invariants.ts`.

**`--seed 1` probe:** P6 — two `buy_automation {assetKind:'security_camera', linkedId:'A'|'B'}` calls both returned `OK`, `assetCount:2`; `advance_one_day` **threw** `TypeError: state contains duplicate notice IDs`. Both purchases are legitimate (`installedSecurityCameras` at `automation-assets.ts:307-314` explicitly counts multiple cameras), so this is a reachable agent action.

**Impact:** buying a second camera, feeder, or any same-kind asset permanently breaks Night settlement for the run — automation capital cannot be scaled, the opposite of a live once-per-night effect loop.

**Fix:** change `applyAssetEffect(state, kind, clock, linkedId, assetId)` and include `assetId` in the notice id (e.g. `NOTICE-AUTO-EFFECT-${year}-${day}-${assetId}-${note.code}`), or route the id through `src/farmbench/core/ids.ts#uniqueNoticeId` against `next.notices` (already done in the irrigation branch at `automation.ts:136-139`). Add a regression test that two `security_camera` assets survive a night tick.

---

## F2 — High: wear is charged on nights when the effect is a no-op

**File/symbol:** `src/farmbench/engine/automation.ts#runNightAutomations:267-271` (continuous path) and `:231-243` (rule path) call `useAutomationAsset` — which always subtracts one condition point at `src/farmbench/engine/automation-assets.ts#useAutomationAsset:291-303` — *before* `applyAssetEffect`, and never consult the returned `AutomationEffectResult.notes` or `result.state` to decide whether to wear.

**Live-caller chain:** `useAutomationAsset` ← `automation.ts:231,267`; `applyAssetEffect` ← `automation.ts:35` ← `applyAutomationEffect` (`automation-effects.ts#applyAutomationEffect:445`), whose branches return empty `notes` when there is no work: `autoFeed:58` (`head<=0`), `autoEggCollection:136,156`, `autoMilking:214`, `autoScraping:248`, `autoIrrigationTuning:337`, `autoGrainDrying:376`.

**`--seed 1` probe:** P7 A — 100 nights of wear, only **7** `AUTOMATION_FEED_DELIVERED` notices, **92** nights worn with neither a delivery nor a no-feed notice. P9 diagnostic: by day 8 the herd had `head:0` with 1708 kg feed still in inventory, and `applyAutomationEffect('auto_feeder')` returned `notes:[]` — yet wear continued. P3 D days 98–105 show condition falling `2→1→0` with zero feed notices.

**Impact:** the asset consumes its entire 100-night service life whether or not it produces anything; automation capital is punitive for idle/idle-target assets, and the docs' "each executed night wears the asset" is misleading when "executed" means "did real work".

**Fix:** restructure the loop to apply the effect first and wear only when it mutated state or emitted a real effect note — e.g. skip wear when `effect.notes.length === 0` or when every note code is a no-op code (`AUTOMATION_NO_FEED`, `AUTOMATION_NO_PIVOT`, `AUTOMATION_NO_CASH`); only then call `useAutomationAsset`. Add a probe regression asserting that a night with `notes:[]` leaves `conditionPct` unchanged.

---

## F3 — High: automation is dead for 265 of 365 nights with no agent-visible service signal

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation` has no `automation`/asset/service slice; `src/farmbench/tools/registry/operations.ts#get_automation_status:675-682` returns only `{assets, profiles}` — no `serviceDueDay`, `wornOut` flag, or enabling tool.

**Live-caller chain:** `buildObservation` ← dispatcher `get_observation` / `src/farmbench/providers/session.ts#runProviderDay` (the per-round prompt view); `get_automation_status` is registered in `TOOL_REGISTRY` at phase `*`; condition is written only by `useAutomationAsset:293` and `serviceAutomationAsset:357`, validated by the invariants hub.

**`--seed 1` probe:** P1 — `observationKeys` (36 keys) has no automation field, `observationMentionsAutomation:false`, `automationStatusKeys:["assets","profiles"]`. P5 — after 365 nights both assets ended at `conditionPct:0`: each had `nightsWithWear1:100`, `nightsWithWear0:265`, and only 100 effect notices; `observedAutomationNotices:56`.

**Impact:** an agent that buys automation at day 1 and does not poll `get_automation_status` every ~100 days silently loses all automation effects for 72% of the season while still carrying the capital cost — no alert, no due date, no enabling tool in its prompt.

**Fix:** (1) add `automation:{assets:[{id,kind,conditionPct,serviceCostCents,wornOut,serviceDueDay}], rules:[...]}` to `buildObservation`; (2) extend `get_automation_status` data with `serviceDueDay`, `annualMaintenanceCents` and `enablingTool:'service_automation'` when `conditionPct <= 10`; (3) emit a bounded high-severity `AUTOMATION_SERVICE_DUE` notice from the Night pass so the agent is prompted before assets wear out.

---

## F4 — High: published `powerKw` is cosmetic; the power gate is a farm-wide boolean

**File/symbol:** `src/farmbench/engine/automation-assets.ts#AutomationAssetProfile.powerKw:34` and its nine literals (`:60,71,82,93,104,115,126,139,150`). A repo-wide grep finds `powerKw` nowhere else — no consumer sizes load, checks demand, or limits concurrent assets. The actual gate is `src/farmbench/engine/power-system.ts#powerAvailable:52-57`, a single boolean, and `#installGenerator:174-194` adds a flat `generatorKw` with no load math.

**Live-caller chain:** `powerAvailable` ← `automation.ts:124,212,258` (the three effect gates) and `automation-assets.ts#installedSecurityCameras:312` (theft deterrence); `installGenerator` ← `buyAutomationAsset:265-272` ← `operations.ts#buy_automation:624`. `powerKw` flows only to the agent-facing `get_automation_status` profile table (`operations.ts:680`).

**`--seed 1` probe:** P1 published `powerKw` 3/6/2/4/2/8/2/0/0.5 across the nine assets; live-caller grep returned `powerKw → declaration + literals only`. P4 F: one 20 kW generator carried a feeder through a 3-night outage (`powerAvailable:true`, fuel `200→199 L`, both assets worn once) with no load check.

**Impact:** an agent cannot size backup generation or predict whether a set of high-draw assets will run; the published "power requirement" cannot change any decision, so capital sizing guidance is advisory only.

**Fix:** sum `powerKw` across serviced, linked assets and gate `powerAvailable`/`generatorUsable` on `generatorKw >= totalLoadKw` with a `POWER_LOAD_EXCEEDED` notice naming the shortfall and `enablingTool:'buy_automation'` — or delete `powerKw` from `AutomationAssetProfile` and document power as a single farm-wide switch.

---

## F5 — Medium: grid restored at the end of the last outage night, before Night theft settlement reads power

**File/symbol:** `src/farmbench/engine/automation.ts#runNightAutomations:281` calls `advancePowerNight(next)`; `src/farmbench/engine/power-system.ts#advancePowerNight:116-128` sets `gridUp:true` when `outageDaysRemaining` reaches 0. This runs inside the scheduler system (`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-34`, `scheduler` index 3), while `src/farmbench/engine/finance-system.ts:108` runs `theftNight` at index 13.

**Live-caller chain:** `runNightAutomations:281` ← scheduler system ← `runTick` → finance system `:108` → `src/farmbench/engine/finance/transfers-night.ts#theftNight:118` → `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor:345` (`:346` uses `installedSecurityCameras`) → `automation-assets.ts#installedSecurityCameras:307-314` → `powerAvailable(state)`.

**`--seed 1` probe:** P2 night 3 (`outageDaysRemaining:2→1`, `gridUp:false`) vs night 4 (`1→0`, `gridUp:true`) — the flip happens on the final reported outage night; the code chain above is deterministic, so finance settlement on that night sees `powerAvailable:true` even though the automation gate reported `power_unavailable` for that same night.

**Impact:** one Night carries two power truths; a serviced camera deters theft on the last outage night although automation was dark, contradicting `lat.md/land-water.md#Farm utilities`'s "stops automation until supply returns".

**Fix:** move `advancePowerNight` out of `runNightAutomations` into a dedicated end-of-Night system ordered after `finance` (or return the restored state from the scheduler and apply it in `createFinanceSystem` after theft settlement), so every Night consumer sees one consistent `powerAvailable` value.

---

## F6 — Medium: shared-asset rules report `applied:true` although no effect runs

**File/symbol:** `src/farmbench/engine/automation.ts#runNightAutomations:222-230` — when `wornAssets.has(asset.id)`, it pushes `{applied:true, reason:'asset_executed:${kind}:shared_rule_asset'}` and `continue`s before `useAutomationAsset`/`applyAssetEffect`.

**Live-caller chain:** `runNightAutomations:222` ← `scheduler/index.ts:991` ← `runTick` → `AUTOMATION_EXECUTED` notices at `scheduler/index.ts:998-1013` → `src/farmbench/engine/observe.ts#buildObservation` → provider prompt.

**`--seed 1` probe:** P4 B2 — three `security` rules + one `security_camera` + one `generator_auto_transfer`; notices were `SEC-1 … asset_executed:security_camera:0h_hands_required`, `SEC-2 … shared_rule_asset`, `SEC-3 … shared_rule_asset`, while each asset's condition fell exactly once. `applied:true` cannot be reconciled with the single effect.

**Impact:** the agent over-counts executed rules and cannot tell which rule actually drove the effect, undermining the observability of "one effect per night".

**Fix:** set `applied:false` and `reason:'asset_already_executed_tonight:<asset.id>'` on the `wornAssets.has` branch, or make `applied:true` mean "this rule's asset effect ran" by emitting the real effect code and asset id in `AutomationExecution`.

---

## F7 — Medium: non-irrigation power failures are notice-only, duplicated, and give no recovery hint

**File/symbol:** `src/farmbench/engine/automation.ts:212-220` (rule path) and `:258-266` (continuous path) push a bare `reason:'power_unavailable'` execution with no dedicated notice, cost, or enabling tool. Contrast the irrigation branch at `:124-149`, which emits `IRRIGATION_POWER_UNAVAILABLE` naming `buy_automation`.

**Live-caller chain:** both branches ← `runNightAutomations:58` ← scheduler system ← `runTick` → `AUTOMATION_EXECUTED` notices (`scheduler/index.ts:1003-1010`) → `buildObservation`; `get_power_status` (`operations.ts:715-729`) is the only power read the agent can call.

**`--seed 1` probe:** P4 E — one feeder + one `auto_feeder` rule + 3-night outage produced two notices in one night: `Night rule AUTO-FEED-R (auto_feeder): power_unavailable` and `Night rule asset:AUTO-ASSET-1 (auto_feeder): power_unavailable`; no feed effect, no wear, and no `IRRIGATION_POWER_UNAVAILABLE`-style hint.

**Impact:** a text-only agent cannot tell that power was the blocker or what to do next (`refuel_generator` / `buy_automation`), and duplicate notices consume the capped observation window.

**Fix:** emit one structured `POWER_UNAVAILABLE` notice per asset per night (dedupe by asset id) carrying `assetId`, `ruleId`, `enablingTool:'refuel_generator'`, and the generator fuel state, mirroring `automation.ts:131-148`.

---

## F8 — Low: robotic-milker collect gate ignores power

**File/symbol:** `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock:617` calls `assetForRule(state, 'set_milking', herd.id) !== undefined` to satisfy the dairy parlor equipment gate, with **no** `powerAvailable(state)` check; contrast the Night robot path at `automation.ts:212`, which is power-gated before `autoMilking`.

**Live-caller chain:** `manage_livestock action=collect` (`livestock.ts:12-20`) → `collectLivestock:551` → `assetForRule` (`automation-assets.ts:317-330`) → `AUTOMATION_ASSET_PROFILES.robotic_milker.ruleKind:'set_milking'` (`automation-assets.ts:76`). The night equivalent runs `applyAutomationEffect('robotic_milker')` at `automation.ts:456-457`.

**`--seed 1` probe:** not reachable on the stock opening — P7 B observed `borrow_operating_line` `INVALID_AMOUNT`, robotic-milker `INSUFFICIENT_FUNDS`, and a 25-head dairy housing cap below `minScale:40`. This finding rests on the live-caller chain above, not a staged-state probe. With power down and a serviced robot, the gate would still pass.

**Impact:** a serviced but unpowered powered-asset can unlock the economic milk collect path, so power is not a true prerequisite for the robot's value outside the Night tick.

**Fix:** require `powerAvailable(state)` alongside `hasRobot` at `registry-livestock.ts:617` (or add a power-aware `assetForPoweredRule` helper), returning `PREREQUISITE` with `enablingTool:'refuel_generator'` when the grid is down and no generator carries load.

---

## F9 — Low: a full season of execution evidence is not queryable through the tool surface

**File/symbol:** `src/farmbench/engine/observe.ts#MAX_OBSERVED_NOTICES` caps notices; `src/farmbench/engine/automation.ts#AutomationExecution:20-26` is converted to notice strings at `scheduler/index.ts:998-1013` and never stored as a structured `automationExecutions` seam. No `get_automation_log` tool exists in `TOOL_REGISTRY`.

**Live-caller chain:** `runNightAutomations` → scheduler notices → `buildObservation` (last ~100 notices) → provider prompt; `src/farmbench/engine/scoring.ts#scoreFarmRun` collects no automation NAV bucket or execution evidence.

**`--seed 1` probe:** P5 — `executionNotices:730` in state, `effectNoticesByCode:{AUTOMATION_VENTILATION_DONE:100, AUTOMATION_SECURITY_MONITORED:100}`, but `observedAutomationNotices:56` in the final observation.

**Impact:** the settled state contains proof that once-per-night execution held, but the agent can see only the last ~8% of it and no published artifact can assert the invariant from public tools.

**Fix:** add a bounded `automationExecutions` seam written by `runNightAutomations` (`{day, assetId, kind, effectCodes, wearCharged, powerAvailable}`), a paginated `get_automation_log` tool, and feed the log tail into `buildObservation` and `src/farmbench/validity/evidence.ts#buildValidityEvidence`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Same-kind asset notice ids collide; two cameras throw `state contains duplicate notice IDs` and break Night |
| F2 | High | Wear charged before/independent of effect: 100 wear points but 7 deliveries, 92 no-op wear nights |
| F3 | High | No automation slice or service-due alert; assets dead for 265/365 nights without agent visibility |
| F4 | High | `powerKw` has no consumer; one generator powers unlimited load, so published power demand is cosmetic |
| F5 | Medium | `advancePowerNight` restores grid before finance theft settlement; cameras deter theft on the last dark night |
| F6 | Medium | `shared_rule_asset` executions report `applied:true` though no effect ran |
| F7 | Medium | Non-irrigation `power_unavailable` is a duplicate notice-only reason with no recovery hint |
| F8 | Low | `assetForRule` milking collect gate ignores `powerAvailable`, so an unpowered robot still unlocks collect |
| F9 | Low | 730 execution notices in state, only 56 observable; no structured log or `get_automation_log` tool |
