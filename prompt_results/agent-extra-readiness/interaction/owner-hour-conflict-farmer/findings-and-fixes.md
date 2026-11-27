# Findings and fixes — owner-hour / injury bound on off-farm work

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/script probe that produced the observed result. Probe outputs are summarized in [README.md](README.md).

---

## F1 — Critical: an `ill` owner still books off-farm work and posts real cash

**File/symbol:** `src/farmbench/tools/registry/finance.ts#financeToolEntries / record_ancillary_income:1806-1810` — `const ownerAvailable = state.extendedSystems?.ownerInjury?.unavailable !== true;` derives availability from the injury seam alone; `ownerLifecycle` and `isOwnerUnavailable` are never consulted on this path. The intended helper is `src/farmbench/engine/wellbeing-system.ts#isOwnerUnavailable:417-424` (returns true for `lifecycle.status === 'ill'`).

**Live-caller chain (actual):** `src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `src/farmbench/runner/dispatcher.ts#invokeTool:1308` → `finance.ts#record_ancillary_income:1723` → hand-written check at 1806 → `ownerHourConflict(1816)` / `offFarmWageCents(1824)` → `postLedgerEntry:2003` → `extendedSystems.ancillary:2034-2045`. **Live-caller chain (should be but is not):** invokeTool → handler → `isOwnerUnavailable(seam, lifecycle)` → `ownerAvailable` → conflict/wage. Contrast live callers of the same helper that *do* pass lifecycle: `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick:271-275` and `#applyHouseholdNight:487-490`; `src/farmbench/engine/observe.ts#buildObservation:1299`; `src/farmbench/tools/registry-work-order-activation.ts:160`; `src/farmbench/tools/registry/labor.ts:450`.

**`--seed 1` probe:** inject `ownerLifecycle:{status:'ill',illnessSeverityPct:100,illnessDaysRemaining:30}` with no injury seam. `illLifecycle.helperIsOwnerUnavailable: true`; `illLifecycle.observationOwner.unavailable: true`; `record_ancillary_income` → `code:'OK'`, `grossCents:7000`, `recordedCents:6000`, `cashCents 10,000,000 → 10,006,000`, `custom_work` +6000, `ancillaryIncomeCents:6000`. The same booking with an unavailable injury seam → `CAPACITY_EXCEEDED` and zero cash delta.

**Impact:** the published guarantee (`lat.md/community-welfare.md#Owner wellbeing:47` "illness as lost owner labor"; `src/farmbench/engine/ancillary-income.ts:8-9` "an injured owner stops the off-farm wage") is false on the settlement path. Illness is Night-rollable (`owner-lifecycle.ts:225-232`, 0.2%/night), so an agent can collect off-farm wages while the farm treats it as unavailable labor.

**Fix:** import `isOwnerUnavailable` in `finance.ts` and replace lines 1806-1807 with `const ownerAvailable = !isOwnerUnavailable(state.extendedSystems?.ownerInjury, state.extendedSystems?.ownerLifecycle);`; forward that boolean to both the conflict check and `offFarmWageCents`; add a `--seed 1` regression injecting `status:'ill'` that asserts `CAPACITY_EXCEEDED`, zero cash delta and no ledger postings.

---

## F2 — High: the native tool schema cannot express the off-farm wage or explicit owner hours

**File/symbol:** `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS:126` lists `offFarmHours` but not `wageCentsPerHour` or `ownerHours`; `src/farmbench/tools/registry/finance.ts#record_ancillary_income:1802-1805,1811-1816` reads all four keys and silently defaults the wage to 0 and hours to `units + offFarmHours`.

**Live-caller chain:** `src/farmbench/tools/registry.ts#exportToolSchemas:562-575` → `providerVisibleTools()` → generated `inputSchema` → `src/farmbench/providers/prompt.ts#providerToolsForSession` (native tool-callers see only these properties). The handler keys are read through `numberArg` at dispatch (`dispatcher.ts#invokeTool:1308`), so the mismatch is invisible to type checking.

**`--seed 1` probe:** `schema.{hasWageCentsPerHour:false, hasOwnerHours:false, hasOffFarmHours:true, hasRateCents:true, hasUnits:true, hasOfferId:true}`. A schema-following booking `{rateCents:1000,units:2,offFarmHours:5}` → `code:'OK'`, `grossCents:2000`, `recordedCents:2000`, `cashCents:10,002,000` — the 5000c off-farm wage is silently omitted. Supplying the undeclared `wageCentsPerHour:1000` out-of-band yields 7000c gross / 6000c cash (stage 2). The `ownerHours:20` refusal works only via that undeclared key (`hourConflictExplicit`); the schema-visible route needs `offFarmHours:20` to trip the same guard (`hourConflictViaOffFarmHours`).

**Impact:** the agent the benchmark scores cannot reach the off-farm wage helper or express the hour budget it is supposed to be bounded by; `lat.md/tool-domains.md#Schema fallbacks:31-35` overstates the generated schema coverage for this tool.

**Fix:** add `wageCentsPerHour` and `ownerHours` to `ALL_TOOL_ARG_KEYS` (or give `record_ancillary_income` a hand-written closed schema), regenerate `src/farmbench/api-manifest.json`, and reject a call with `offFarmHours > 0` and no wage source rather than defaulting to 0.

---

## F3 — High: owner-status tools and observation capacity fields misreport a sick owner

**File/symbol:** `src/farmbench/tools/registry/observe.ts#observeToolEntries:1308-1315` (`get_owner_status`) and `:1190-1196` (`get_wellbeing_status`) call `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload:433-453`, which invokes `isOwnerUnavailable(injury)` with no lifecycle argument (line 453); `#ownerRecoveryGuidance:494-520` likewise reads only `ownerInjury` (499-502), so `condition`, `capacityMultiplier` and `expectedRecoveryDay` ignore illness.

**Live-caller chain:** `dispatcher.ts#invokeTool:1308` → `observeToolEntries` → `ownerStatusPayload` → `isOwnerUnavailable(seam)` (lifecycle omitted). `buildObservation:1291-1323` computes `unavailable` with lifecycle (line 1299) but fills `condition`/`capacityMultiplier`/`expectedRecoveryDay` from `ownerRecoveryGuidance` (1305, 1320-1322), so even one observation contradicts itself.

**`--seed 1` probe:** under `status:'ill'`, `get_owner_status` → `{unavailable:false, condition:'fit', capacityMultiplier:1}`; `get_observation.owner` → `{status:'ill', unavailable:true, laborFactor:0, condition:'fit', capacityMultiplier:1, expectedRecoveryDay:1}`. With an injury seam the same tools correctly show `unavailable:true`, `condition:'unavailable'`, `capacityMultiplier:0`.

**Impact:** a text-only agent asking the dedicated status tool is told it is fit and fully capacity'd while the farm blocks its field work; this masks the very bound under audit.

**Fix:** add an optional `ownerLifecycle` parameter to `ownerStatusPayload` and `ownerRecoveryGuidance`, pass `state.extendedSystems?.ownerLifecycle` at `observe.ts:1193-1196,1305,1311-1314`, `scheduler.ts:232-234` and `dispatcher.ts:1264,1283`, and derive `condition`/`capacityMultiplier`/`expectedRecoveryDay` from the same `isOwnerUnavailable(seam, lifecycle)` call.

---

## F4 — High: the published 50–100% illness severity has no live consumer

**File/symbol:** `src/farmbench/engine/owner-lifecycle.ts#ownerLaborFactor:154-161` returns `1` active, `0` retired/deceased and `0..0.5` ill; `#requiredHiredCoverageShare:164-168` wraps it. `illnessSeverityPct` is validated/written at `owner-lifecycle.ts:41-48,87-116,234-240,266-287` but never read by `src/` outside this module (grep over `src/farmbench/**` for `ownerLaborFactor|requiredHiredCoverageShare|illnessSeverityPct` shows only owner-lifecycle.ts definitions/uses).

**Live-caller chain:** none in production. The only call is `requiredHiredCoverageShare` → `ownerLaborFactor` inside the same file, and `requiredHiredCoverageShare` itself has no caller. `buildObservation:1300-1303` reimplements a binary `laborFactor` (0 for ill/retired/deceased, else 1); `scheduler/index.ts:190,359,1020` uses binary `isOwnerUnavailable`.

**`--seed 1` probe:** `illLifecycle` used `illnessSeverityPct:100`; a 50% episode is equally valid (`owner-lifecycle.ts:94-96`) and would behave identically because the field is never read. The status tool reported `capacityMultiplier:1` and the ancillary booking succeeded with 12 available hours (F1), i.e. no partial reduction in any observable or settlement value.

**Impact:** `lat.md/community-welfare.md#Owner work capacity:49-53` and `owner-lifecycle.ts:82-86` promise a graded 50–100% labor reduction with hired coverage; in practice availability is binary and off-farm hours are unaffected.

**Fix:** call `ownerLaborFactor` from `ownerStatusPayload`, `buildObservation:1300-1303`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:74-76` and the `finance.ts:1808` hour budget; or remove the helpers and correct the documentation to say the model is binary.

---

## F5 — Medium: `ownerHourConflict` is checked against a flat 12-hour constant

**File/symbol:** `src/farmbench/tools/registry/finance.ts#OWNER_ANCILLARY_HOURS_AVAILABLE:98 = 12`, passed to `src/farmbench/engine/ancillary-income.ts#ownerHourConflict:72-79` at `finance.ts:1816`. The helper itself is live (`TOOL_REGISTRY` → `invokeTool:1308` → `finance.ts:1723` → 1816) but its second argument never comes from `SUSTAINABLE_DAILY_HOURS` (`wellbeing-system.ts:12 = 10`), `ownerCapacityMultiplier` (`wellbeing-system.ts:386-399`), or `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity`.

**Live-caller chain:** `finance.ts:1808-1810` sets `ownerHoursAvailable = ownerAvailable ? 12 : 0`; no other production caller computes this value. The docs' "competes with farm chores" (`lat.md/enterprise-economics.md:11`) and helper comment "peak week" (`ancillary-income.ts:66-70`) have no chore-demand input.

**`--seed 1` probe:** convalescent owner with `severity:2, recoveryDaysRemaining:10` → `get_owner_status.capacityMultiplier:0.29`, `condition:'recovering'`, yet a 12-hour booking is `OK` (+6000c) and 13 hours is `CAPACITY_EXCEEDED` — the identical boundary to a fit owner. Healthy explicit 20h → `CAPACITY_EXCEEDED` with `ownerHoursAvailable:12`.

**Impact:** partial injury state does not reduce the off-farm hour budget; the bound is a single flat threshold rather than a cross-domain capacity link.

**Fix:** derive `ownerHoursAvailable` from `OWNER_ANCILLARY_HOURS_AVAILABLE * ownerCapacityMultiplier(seam)` minus scheduled owner hours from `phaseCapacity`, publish it in the observation, and add a `--seed 1` convalescent-hours regression.

---

## F6 — Medium: orientation never offers the tool, the owner view or the hour budget

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:1215-1216` slices four opportunities; `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable:386` gates `custom_work` on `finance.cashCents > 0` but `#opportunityRelevance:515-517` gives it relevance only when `extendedSystems.ancillary` exists — a seam created by the tool itself at `finance.ts:2034-2045`. `buildObservation:1291-1293` omits `owner` until injury/lifecycle exists; `finance.ts:1721-1722` description omits owner hours, injury and `CAPACITY_EXCEEDED`.

**Live-caller chain:** `dispatcher.ts#invokeTool` → `get_observation` → `buildObservation` → `visibleProfitOpportunities:526-539` → four-item slice; `TOOL_REGISTRY` → `exportToolSchemas:562-575` → provider-facing description.

**`--seed 1` probe:** `orientation.opportunityIds: ['poultry','crop','livestock_processing','herd','health','bootstrap_herd','soil_test','precision']`, `ancillaryOpportunity:null`, `ownerView:null`, `ownerAlerts:[]`, while `toolRegistered:true`, `availableInMorning:true`. On a healthy opening the agent sees no reason to attempt off-farm work and cannot learn the 12-hour budget without a rejected call.

**Fix:** make `custom_work` unconditionally relevant when cash > 0; add an `offFarm` view with `ownerHoursAvailable`, condition and `tool:'record_ancillary_income'`; extend the tool description with the bound and refusal code.

---

## F7 — Medium: Night "zero off-farm income" is a disconnected counter, not a settlement reversal

**File/symbol:** `src/farmbench/engine/labor-system.ts#applyHouseholdNight:442-447` documents "zeroes off-farm income while the owner is unavailable"; lines 487-514 call `src/farmbench/engine/household-system.ts#ownerOffFarmIncomeCents:40-48` on `householdSeam.offFarmIncomeCents`. `src/farmbench/tools/registry/finance.ts#record_ancillary_income:2034-2045` writes only `extendedSystems.ancillary` and never the household seam.

**Live-caller chain:** `src/farmbench/engine/tick.ts#runTick` → `src/farmbench/engine/labor-system.ts#createLaborSystem.run` → `applyHouseholdNight` (night branch) → `ownerOffFarmIncomeCents` → `householdSeam.offFarmIncomeCents`. The settlement chain `invokeTool → finance.ts:2003-2045 → ledger/ancillary` never intersects it.

**`--seed 1` probe:** with an ill lifecycle and a household seam, booking posts +6000c `custom_work` / `ancillaryIncomeCents:6000`. After advancing through Night (3 phase steps to day 2), `householdSeam.ownerAvailable:false` and `illnessDaysRemaining:29`, but `custom_work:+6000`, `ancillaryIncomeCents:6000` and `cashCents:9,946,903` still reflect the booking; `householdSeam.offFarmIncomeCents` is 0 both before and after (it was never written by the tool).

**Impact:** the documented zeroing has no effect on real cash; an auditor reading `labor-system.ts:442-447` would conclude the off-farm wage is stopped at Night when it is not.

**Fix:** have `record_ancillary_income` write the booked wage into `householdSeam.offFarmIncomeCents`, and make `applyHouseholdNight` reverse or flag the posted cash when `ownerAvailable` is false; otherwise delete the misleading comment and rename the field to make its advisory role explicit.

---

## F8 — Low: `heroScheduleDetected` is a published helper with no live caller

**File/symbol:** `src/farmbench/engine/wellbeing-system.ts#heroScheduleDetected:222-235`; named in `lat.md/livestock.md#Owner load and wellbeing:31-35`. Grep over `src/farmbench/**` shows no production caller; only the public barrels (`public/engine.ts:270`-area, `public/engine-operations.ts:263`) re-export it.

**Live-caller chain:** none. The adjacent overload machinery *is* live (`workOrderSlipRate:183-191` is called by `src/farmbench/engine/scheduler/index.ts:153` and `ownerStatus:256`; `ownerInjuryProbability:199-214` by `labor-system.ts:302`), so Slip-rate risk is real, but the documented sustained-overload detector never fires.

**`--seed 1` probe:** registry/helper trace only (`heroScheduleDetected` absent from all `src/` call sites); no observation or notice carries a hero-schedule flag in any probe output.

**Fix:** call `heroScheduleDetected` from `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick` using the rolling worked-hours history and emit an alert in `buildObservation`, or remove the helper and its doc sentence.

---

## F9 — Low: `rest_until_fit` recovery guidance ignores illness

**File/symbol:** `src/farmbench/tools/registry/labor.ts#laborToolEntries:445-466` (`rest_until_fit`) is availability-gated with `isOwnerUnavailable(seam, lifecycle)` (449-453) but its handler returns `ownerRecoveryGuidance(state)`; `src/farmbench/engine/wellbeing-system.ts#ownerRecoveryGuidance:494-520` reads only `extendedSystems.ownerInjury` (499-502), not `ownerLifecycle`.

**Live-caller chain:** `dispatcher.ts#invokeTool:1264-1283` special-cases `rest_until_fit` and spreads `ownerRecoveryGuidance` into the result; `rest_until_fit` availability in `labor.ts:449-453` correctly includes illness, so the tool is offered to an ill owner whose returned guidance says there is nothing to recover from.

**`--seed 1` probe:** ill-lifecycle observation showed `expectedRecoveryDay:1`, `condition:'fit'`, `capacityMultiplier:1`, `recoveryDaysRemaining:0`, `alternatives:[]` despite 30 `illnessDaysRemaining` — the same payload `rest_until_fit` would return. Under an injury seam the payload correctly reports 21 nights and recovery alternatives.

**Impact:** the alternative offered to a sick owner in `owner:recovery` alerts is misleading and reports no recovery horizon, weakening the delegation path the docs promise.

**Fix:** pass `ownerLifecycle` into `ownerRecoveryGuidance` and derive `expectedRecoveryDay` from `illnessDaysRemaining` when `status:'ill'`; add a `--seed 1` test asserting `rest_until_fit` reports the illness recovery window.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `ill` owner books off-farm work: `OK` +6000c cash despite `isOwnerUnavailable === true` |
| F2 | High | Provider schema omits `wageCentsPerHour`/`ownerHours`; native booking earns 0 wage |
| F3 | High | `get_owner_status` reports an ill owner `fit`/capacity 1 while observation says unavailable |
| F4 | High | Illness severity 50–100% never applied; `ownerLaborFactor` has no live caller |
| F5 | Medium | Flat 12-hour `ownerHourConflict` ignores chores and 0.29 convalescent capacity |
| F6 | Medium | No owner view, hour budget or `record_ancillary_income` opportunity in orientation |
| F7 | Medium | Night "zero off-farm income" counter never written by settlement; cash survives |
| F8 | Low | `heroScheduleDetected` published with no production caller |
| F9 | Low | `rest_until_fit` recovery guidance ignores `ownerLifecycle.status:'ill'` |
