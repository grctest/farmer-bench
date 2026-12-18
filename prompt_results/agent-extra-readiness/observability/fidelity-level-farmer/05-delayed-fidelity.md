# Stage 5 — Delayed fidelity

**Verdict: FAIL.** Delayed suppression works on the canonical observation, but the same current-day records are readable through ordinary read tools whose payload is a root-level array (`get_notices`, `get_work_orders`, …), the canonical view still carries the current-day transcript, and the alert policy does not match its documentation.

## What the docs promise

`lat.md/providers.md#Fidelity and perturbation`: `delayed` "strips current-day notices, postings and events and keeps only expired alerts". The stage question is whether a delayed view ever surfaces a record dated later than the simulated current day.

## What the code does

### Canonical observation (`applyObservability`, `observability.ts` lines 213–240)

- `currentAbsoluteDay = yearIndex * 365 + runDay` (runDay is 1-based, matching `NoticeObservation.day`, so the comparison is internally consistent).
- `notices` kept only when `notice.yearIndex * 365 + notice.day < currentAbsoluteDay`; today's notices are dropped, yesterday's survive, cross-year notices compare correctly because `NoticeState.yearIndex` is required (`engine/state/record-state.ts#NoticeState`).
- `activity.postings` and `activity.events` are set to `[]`.
- `alerts` kept when `expiresAtTick === undefined` or already expired.
- `activity.transcript` survives because it was injected just before projection (`dispatcher-transcript.ts` lines 83–90) and the branch spreads `...observation.activity` while replacing only postings/events. `deadlines`, `fields`, `herds`, `workOrders`, `finance`, `yesterday` and all forecast/pending slices remain (FB-13).

### Arbitrary read payloads (`applyAgentObservability`, `observability.ts` lines 397–514)

`projectValue` filters an array only when the enclosing key is in `CURRENT_DAY_KEYS` (`notices`, `postings`, `events`, `transcript`, `activity`). At the root of a payload the key is `'root'`, so a root-level array is never filtered.

`src/farmbench/tools/registry/observe.ts#observeToolEntries` returns exactly such arrays for the core reads when no paging arguments are supplied (`#optionalPage` returns `rows` directly): `get_notices`, `get_work_orders`, `get_fields`, `get_inventory`. A `get_notices` call under `delayed` therefore returns today's notices in full, while `get_observation` hides them.

**Live-caller chain:** `invokeTool` → `invokeToolDispatch` → `invokeToolCore` → `tool.invoke` (`observeToolEntries`) → `observationWithSessionContext` → `applyAgentObservability` → `projectValue`.

## Defects

### FB-01 (High) — delayed leaks current-day records through root-array read tools
Today's notices (and any today-dated entries in the other core reads) are visible through `get_notices` etc. under `delayed`, because the filter is a property-name denylist rather than a date rule. The same hole exists for object-wrapped lists (`{items:[…]}`): recursion only descends into values whose key is in `CURRENT_DAY_KEYS`, so `items` inside an `activity` object is filtered but `items` inside any other envelope is not. `get_notices` is the recovery tool for notices, so the delayed agent can trivially recover exactly what the fidelity is meant to withhold.

### FB-13 (Medium) — the canonical delayed view keeps the current-day transcript and all non-expiring alerts
`applyObservability` clears postings and events but not `activity.transcript`, which `applyAgentObservability` treats as a current-day key (`CURRENT_DAY_KEYS` includes `transcript`). The alert filter keeps every alert without `expiresAtTick`; most engine alerts have no expiry, so "only expired alerts" is not what the code does. Either the doc or the implementation must change; as written, a delayed view discloses current-day activity.

### FB-14 (Low) — date heuristics misfire in `withoutCurrentDay` / `isCurrentDayRecord`
`isCurrentDayRecord` treats a record as current-day when `day === currentDay` and `yearIndex === undefined`; a historical record from a previous crop year with the same day number is therefore hidden. It also only recurses through keys in `CURRENT_DAY_KEYS`, so a current-day record nested under any other container key leaks.

**Fix:** replace the key-name denylist with a date-based predicate applied to every record at every depth (drop when the record's absolute day is greater than the current one), apply the same predicate to `activity.transcript` in `applyObservability`, decide the alert policy explicitly (expired-only vs persistent-allowed) and align `providers.md`, and require an explicit year match when a record carries a year.

## What works

- Today's notices are correctly hidden in `get_observation` and in the provider prompt.
- Cross-year arithmetic in the canonical path uses the same 1-based day convention on both sides.
- Postings and events are cleared on the canonical view.
