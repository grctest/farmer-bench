# Findings and fixes — information-staleness farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe that produced the observed result. Probe outputs are summarized in [README.md](README.md) and stored verbatim in [`probes/out-seed1.json`](probes/out-seed1.json).

---

## F1 — Critical: imagery staleness alerts fire only after expiry, so they cannot change a decision

**File/symbol:** `src/farmbench/engine/imagery.ts#imageryAlerts:296-314` — lines 302-307 compute `now = yearIndex*365 + day` and `valid = orderedYearIndex*365 + validUntilDay`, then keep only `now > valid`. There is no lead window and no `infoNotExpired` call.

**Live-caller chain:** `src/farmbench/engine/observe.ts:121` (import) → `#buildObservation:936-973` (spread at line 949) → `get_observation` in `src/farmbench/tools/registry/observe.ts:251-274`; and `src/farmbench/tools/registry/imagery.ts#get_imagery_status:77-89` (line 87, count only).

**`--seed 1` probe:** `order_imagery {fieldId:'F-001', productId:'satellite_ndvi'}` on day 1 recorded `validUntilDay: 15`. The 18-day dispatcher walk showed `imageryAlerts` counts `0` on days 1–15 and `1` from day 16; `apply_imagery_prescription` returned `PRECONDITION_FAILED` on days 16–18. The full year walk gave `preExpiryAlertDays: 0`, `daysWithStaleAlert: 338`, with 2 stale orders still alerting at day 365.

**Impact:** "stale advice, imagery and letters are flagged before expiry" (`05-information-staleness-farmer.md` §1-2) is false on the only live path. The warning arrives when the record is already unusable, so it cannot protect a pre-expiry decision. `lat.md/crops.md#Precision imagery and decision support:71-73` promises fresh-reading decision support that this alert never enables.

**Fix:** In `imagery.ts#imageryAlerts:304-307`, introduce `IMAGERY_PREEXPIRY_LEAD_DAYS = 3` and warn when `now >= valid - leadDays && infoNotExpired(order, infoDate(current.yearIndex, current.day))`; emit a distinct `expired` alert after `valid`. Raise severity from `low` (line 312) to `medium` pre-expiry / `high` post-expiry. Add a seed-1 regression test asserting a first alert appears on day 12 for a day-1 satellite order.

---

## F2 — Critical: `infoNotExpired` never gates advice, imagery or letters

**File/symbol:** `src/farmbench/engine/info-state.ts#infoNotExpired:184-192` is the documented freshness predicate (`lat.md/information-programs.md#Information dating:41-43`). Its only live callers are `src/farmbench/engine/info-sensors.ts#activeSensors:145-155` (line 150) and `src/farmbench/engine/info-subscriptions.ts#activeSubscriptions:124-134` (line 128), which feed `tools/registry/info-economy.ts:134,381,505` and `tools/registry/info-value.ts:94-95`. No call exists in `imagery.ts`, `letters.ts`, `info-network.ts`, `info-advice.ts` or `consultation.ts`.

**Live-caller chain (what exists):** `infoNotExpired ← activeSensors/activeSubscriptions ← infoEconomyToolEntries/infoValueToolEntries` only. Imagery instead duplicates the comparison inline at `imagery.ts:225-230`; letters store raw `arrivalDay`/`dueDay` (`letters.ts:74-88,177`); advice stores no expiry at all.

**`--seed 1` probe:** `letters.usesInfoStateExpiry: false`; `advice.infoNetworkKeys: ['adviceVisits','knowledgeFlags','rumours']` (no dated advice record); `imageryTimeline[15].prescriptionCode: 'PRECONDITION_FAILED'` from the inline check, not from `infoNotExpired`.

**Impact:** The shared information-dating contract is real for sensors/subscriptions (out of scope here) but absent from the three artifacts this lens audits. Fixing F1 by calling `infoNotExpired` would close the contract gap; leaving it means imagery, advice and letters each keep a different, partial freshness notion.

**Fix:** Add `expiresYearIndex`/`expiresDay` to `ImageryOrder` (`imagery.ts:62-71`), `LetterRecord` (`letters.ts:74-88`) and a new bounded advice record; derive them with `addInfoDays`; gate prescription/routing/advice use through `infoNotExpired`; and make F1's alert predicate use the same function. Keep sensor/subscription callers unchanged.

---

## F3 — High: the stale alert names no callable enabling tool, and the expired order's own path is closed

**File/symbol:** `src/farmbench/engine/imagery.ts#imageryAlerts:308-313` returns only `{id, kind, message, severity}` with `message: 'Imagery reading for ${fieldId} is stale'`. `src/farmbench/engine/observe.ts#AlertObservation:296-305` has a `requires` lever field (line 303) that this alert does not set. `applyImageryPrescription` rejects expired orders at `imagery.ts:225-230` with `PRECONDITION_FAILED` and no `enablingTool`.

**Live-caller chain:** `imageryAlerts → buildObservation (observe.ts:949) → get_observation (registry/observe.ts:251-274)`; the only imagery enabling hint in the codebase is `NO_MANAGEMENT_ZONES.data.enablingTool = 'soil_test'` (`imagery.ts:239-250`), which solves zone creation, not staleness.

**`--seed 1` probe:** day-16 `alertShape = {id, kind, message, severity}` with no tool field; `statusStale: 1` from `get_imagery_status`; `apply_imagery_prescription` → `PRECONDITION_FAILED` on days 16–18. The refresh that *did* work used a separately ordered `IMG-F-001-0-27-2` after an explicit `soil_test`.

**Impact:** A text-only agent following the alert has no next action. The prompt explicitly treats "an alert naming no usable tool" as a defect (§2, §3.5).

**Fix:** Add `requires: 'order_imagery'`, `enablingTool: 'order_imagery'`, `args: {fieldId, productId}` and `staleOrderId` to the alert object; add a `refresh_imagery` convenience tool (or let `apply_imagery_prescription` accept `fieldId`+`productId` and place a fresh order) so the named lever is callable. Update the provider cheat-sheet (`lat.md/providers#Prompt module`) with the two-step refresh recipe.

---

## F4 — High: advice has no expiring record and rumour staleness can never be true

**File/symbol:** `src/farmbench/tools/registry/info-advice.ts#get_advice:245` writes `observedAt: offsetInfoDays(current, -lagDays)` only into the response; `stalenessMultiplier` (`:166,183`) prices lag at purchase. `src/farmbench/engine/info-network.ts#RumourItem:181-194` defines `stale = observedDay - claimDay > 2` at `#rumourItem:224`, but `#seededBriefingRumours:249-260` defaults `claimDay = observedDay` (line 253), and `src/farmbench/tools/registry/observe.ts:266-270` supplies only three arguments.

**Live-caller chain:** `get_observation → seededBriefingRumours(seed, yearIndex, day)` → `rumourItem(..., claimDay=observedDay)` → `stale` always `false`. Advice visits write `infoNetwork.adviceVisits` with no record list.

**`--seed 1` probe:** `advice.rumourStaleFlags: [false × 7]`; `observedAt: {0,17}` for a lag-1 source on day 18; `infoNetworkKeys: ['adviceVisits','knowledgeFlags','rumours']`.

**Impact:** Advice is priced as if staleness matters but is never dated as state and never flagged. The seven rumour `stale` booleans are decorative — a documented signal that is structurally unreachable, which the prompt treats as advisory-only (§3.6, §4).

**Fix:** Persist a bounded `adviceRecords` list with `observedAt: InfoDate` and `expiresAt = addInfoDays(observedAt, validityDays)`, gate with `infoNotExpired`, and add `adviceAlerts` with `requires:'get_advice'`. Pass a seeded earlier `claimDay` into `seededBriefingRumours` so `stale` can be true, and surface a `staleInfo` count in `buildObservation`.

---

## F5 — High: letters bypass the dating contract, escalate only at due, and route intent-only

**File/symbol:** `src/farmbench/engine/letters.ts#LetterRecord:74-88` has no `expiresYearIndex`/`expiresDay`; `#receiveLetters:177` computes `dueDay` inline; `#lettersAlerts:310-331` fires from arrival and raises `severity:'high'` only when `now >= dueDay`; `#LETTER_TEMPLATES:21` names `test_forage`, which is not a registered tool. `src/farmbench/tools/registry/letters.ts:107` calls `routeLetter(state, letterId, toolName)` without the optional dispatcher at `engine/letters.ts#routeLetter:275-288`.

**Live-caller chain:** `manage_mail route → routeLetter(3 args) → dispatch undefined → no tool invocation`, so `dispatched` is never set; `lettersAlerts → buildObservation (observe.ts:952)`.

**`--seed 1` probe:** first letter arrival day 23 / due day 26 — alert `null` at day 18, `medium` at arrival, `high` at due and after; `routedTo:'test_forage'`, `matchesRequired:true`, `persistedDispatched:null`; `openOk:true`. No pre-due warning and no named tool in the alert message.

**Impact:** Letters are triaged, not refreshed: the agent sees a due-letter nag but cannot act on it through the tool surface, and the named action does not exist.

**Fix:** Convert `LetterRecord` to `InfoDate`-based `arrivalAt`/`dueAt`/`expiresAt` via `addInfoDays`; emit a pre-due alert with `requires: <registered tool id>`; change `lab_report.requiredAction` to `manage_forage` with a lot id; and inject a dispatcher callback from `tools/registry/letters.ts:107` into `routeLetter` so `dispatched` becomes true. Otherwise reword `lat.md/information-programs.md#Physical letters and light triage:47-49` to "records routing intent only."

---

## F6 — Medium: `compareInfoDates` is a published helper with no live caller

**File/symbol:** `src/farmbench/engine/info-state.ts#compareInfoDates:178-181`, named in `lat.md/information-programs.md#Information dating:43`. Grep across `src/` finds only the definition; `src/farmbench/engine/imagery.ts` and `letters.ts` perform their own ordinal arithmetic (`imagery.ts:302-306`, `letters.ts:316,327`).

**Live-caller chain:** none in production. The audit probe calls it directly and confirms correct ordering (`-1`, `0`), so the helper works but is dead code.

**`--seed 1` probe:** `dating.compareInfoDatesLt: -1`, `compareInfoDatesEq: 0`; no production call site found via grep of `src/`.

**Impact:** A documented primitive that orders artifacts is not the one used to decide freshness, so freshness logic is duplicated and can drift. The prompt counts a published function with no caller as a defect (§4).

**Fix:** Route `imageryAlerts` and `lettersAlerts` through `compareInfoDates(current, expiry) > 0`, and have `infoNotExpired` itself delegate to it, giving the helper real callers and one calendar implementation.

---

## F7 — Medium: a refresh changes a field multiplier but creates no work order or settlement evidence

**File/symbol:** `src/farmbench/engine/imagery.ts#applyImageryPrescription:254-292` calls `setVariableIrrigation` (`variable-irrigation.ts:137`) and posts a ledger entry, but never touches the scheduler/work-order layer. `lat.md/scheduler#Work orders:7-11` defines work orders as the single mutation path for field operations.

**Live-caller chain:** `applyImageryPrescription → setVariableIrrigation → field.variableIrrigation → variableIrrigationFactor (variable-irrigation.ts:78) → water-rights.ts:871` in irrigation settlement. The chain is live for physics but bypasses `createWorkOrder`/`activate_work_order`.

**`--seed 1` probe:** day-27 refresh returned `OK`, `variableIrrigation` from `null` → `[{Z-01,0.84},{Z-02,0.84},{Z-03,0.84}]`. A focused dispatcher probe around the successful refresh showed `workOrderCount: 0 → 0` and `workOrderIds: [] → []`; no ledger memo or notice recorded an imagery order id or expiry.

**Impact:** The only observable effect is a silent field multiplier. An agent cannot see, schedule, delegate or audit the refresh through the work-order surface, and a replay cannot attribute an irrigation decision to a fresh reading.

**Fix:** Create or annotate a `variable_irrigation` work order on prescription, and store `imageryOrderId`/`orderedOn`/`refreshedFrom` in the resulting settlement entry so the decision is traceable through `get_work_orders` and the period report.

---

## F8 — Low: `offsetInfoDays` clamps at day zero, misdating early-season advice

**File/symbol:** `src/farmbench/engine/info-state.ts#offsetInfoDays:194-204` uses `Math.max(0, absolute)` before converting back to `{yearIndex, day}`. Its only production caller is `src/farmbench/tools/registry/info-advice.ts:245`.

**Live-caller chain:** `get_advice → offsetInfoDays(current, -lagDays)` → response `observedAt`.

**`--seed 1` probe:** `offsetInfoDays({0,3}, -5) = {0,1}` (clamped) whereas `offsetInfoDays({1,2}, -5) = {0,362}` (correct cross-year). At day 1 with a 3-day lag, advice would be reported as observed on day 1 instead of the previous year's day 363.

**Impact:** Early-season lag dating overstates freshness by up to `lagDays`. It does not affect the mid-season imagery/letter lifecycle but contradicts `lat.md/information-programs.md#Advice and rumours:7-11` for the first days of a run.

**Fix:** Allow negative absolute ordinals and encode them as negative `yearIndex` (relax `infoDate`'s year guard for internal lag dates), or keep the clamp but label the field `observedAtClamped` and stop using it for absolute freshness math in `get_advice`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `imageryAlerts` fires only after `validUntilDay`; 0 pre-expiry days in the seed-1 year |
| F2 | Critical | `infoNotExpired` never gates advice, imagery or letters; only sensors/subscriptions call it |
| F3 | High | Stale alert names no tool and expired order's prescription is `PRECONDITION_FAILED` |
| F4 | High | Advice has no expiring record; all 7 briefing rumour `stale` flags are structurally false |
| F5 | High | Letters skip `info-state.ts`, escalate at/after due, and routing is intent-only |
| F6 | Medium | `compareInfoDates` published with no live production caller |
| F7 | Medium | Refresh changes a field multiplier but creates no work order or settlement evidence |
| F8 | Low | `offsetInfoDays` clamps at day 0, misdating early-season advice lag |
