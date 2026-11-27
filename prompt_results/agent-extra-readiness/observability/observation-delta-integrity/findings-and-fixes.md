# Findings and fixes — observation-delta integrity

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/offline probe that produced the observed result. Probe outputs are summarized in [README.md](README.md) and the stage docs.

---

## F1 — Critical: `observationDelta` is published but dead in production, so no agent ever sees a delta

**File/symbol:** `src/farmbench/engine/observe.ts#observationDelta:1383-1458` — the only implementation of the delta contract. `get_observation` is registered in `src/farmbench/tools/registry/observe.ts#observeToolEntries:247-274` and dispatches via `src/farmbench/runner/dispatcher.ts#invokeToolCore:881,937`, but its handler (lines 256-272) only calls `buildObservation` and attaches `rumours`.

**Live-caller chain:** `observationDelta` → exported at `src/farmbench/public/engine-core.ts:107` → re-exported at `src/farmbench/public/engine.ts:655` → pinned in `src/farmbench/api-manifest.json:675`. The only in-tree calls are `tests/unit/tools/leakage.test.ts:222,239`. Grep over `src/` and `scripts/` finds no production caller; no tool named `*delta*` is registered. The provider loop builds its view through `src/farmbench/providers/prompt.ts#buildDayPrompt:216-233` → `cachedObservation` (`src/farmbench/engine/observe.ts#cachedObservation:89-108`), which also never calls `observationDelta`.

**`--seed 1` probe:** `delta-reconcile.ts` — `get_observation` returned a full 30-key view (`after.isFullView:true`); `seam-defects.ts` — `getObservationHasDeltaFields:[]`; `season.ts` — `deltaFieldHits:0` across 1460 ticks. `observationDelta(before, after)` reconciles perfectly when called **offline**, proving the helper works but is unwired.

**Impact:** the prompt's stated requirement — that the agent see `noticeCountDelta`, `workOrderCountDelta` and `financeDelta` reconciling to `changes` — is false on every production path. A real agent plays all 365 days on full views even when notice counts churn past the cap (F2).

**Fix:** (1) hold the previous view on the `ToolSession` and add a read-only `get_observation_delta` tool (or an optional `sinceTick`/`previous` argument on `get_observation`) that returns `observationDelta(previous, current)`; (2) add a `kind:'observation'|'delta'` discriminant; (3) add a seed-1 dispatcher test asserting the delivered payload carries all three delta fields; (4) document the contract in `lat.md/tools.md#Observations`. If the helper is intentionally offline-only, delete it from the public barrels and manifest instead of advertising it.

---

## F2 — High: notice cap/count asymmetry reports phantom removals and breaks count reconciliation

**File/symbol:** `src/farmbench/engine/observe.ts#MAX_OBSERVED_NOTICES:41-42`; `#buildObservation:1006-1021` builds `notices` from `state.notices.slice(-100)` but line 1231 publishes `noticeCount: state.notices.length`; `#observationDelta:1426` feeds those capped arrays into `optionalChanges`, while lines 1452-1454 compute `noticeCountDelta` from the full counts. `#recordChanges:2141-2162` derives `removedIds` from the 100-item window only.

**`--seed 1` probe:** `seam-defects.ts` (`A`) — a seed-1 state with 150 notices then one added produced `noticeCountDelta:1`, `changes.notices.added:['N-0150']`, `changes.notices.removedIds:['N-0050']`; `removedStillInState:true` and `added − removed = 0 ≠ 1`. `season.ts` shows this is ordinary play, not a synthetic edge: day 92 had `noticeCount:113` / 100 observed, day 183 had `noticeCount:205` / 100 observed.

**Impact:** an agent reconciling the count against the visible change sets sees a notice "removed" that is still in the farm, or a suppressed net change (0 vs 1). This is exactly the stale/invented-state hazard the lens targets.

**Fix:** (1) derive `noticeCountDelta` from the same visible slice (`added.length − removedIds.length`) or publish `noticeCountTotal` and `noticeViewWindow` alongside a visible `noticeCount`; (2) rename `changes.notices.removedIds` to `droppedFromViewIds` (or add `reason:'cap'`) so a view-window slide is not read as a state deletion; (3) apply the same annotation to `workOrder.removedIds` from terminal-status filtering (lines 166-170, 858-859); (4) add a regression test with >100 notices asserting reconciliation.

---

## F3 — High: `financeDelta` fabricates a NAV movement when one side is undefined

**File/symbol:** `src/farmbench/engine/observe.ts#observationDelta:1414-1419` — emits `navCents` whenever `previous.finance.navCents !== current.finance.navCents`, then computes `(current.navCents ?? 0) - (previous.navCents ?? 0)`. `#Observation.finance.navCents:503` is optional (`"buildObservation always populates it"`), so hand-built observations can legally omit it. The declared contract at `#ObservationDelta.financeDelta.navCents:651` does not distinguish a real movement from a fallback artifact.

**`--seed 1` probe:** `seam-defects.ts` (`B`) — with real NAV `21,166,000`, an undefined `before` side emitted `financeDelta.navCents:+21,166,000`; an undefined `after` side emitted `−21,166,000`. An `undefined → 0` pair also emits a present-but-zero delta.

**Impact:** a caller can observe a ±$211,660 NAV swing that never happened, enough to drive an irrational plant/harvest/liquidation decision. `lat.md/tools.md#Observations` promises NAV follows the terminal-basis rule; this fallback bypasses it.

**Fix:** (1) omit `navCents` from `financeDelta` when either side is undefined, comparing resolved-with-sentinel values rather than raw `!==`; (2) preferably make `Observation.finance.navCents` required and introduce a separate hand-built type; (3) add a regression test asserting no fabricated delta for `undefined → number`, `number → undefined`, and `undefined → 0`.

---

## F4 — Medium: the delta contract omits whole classes of observation state

**File/symbol:** `src/farmbench/engine/observe.ts#ObservationDelta:638-663` — top-level delta fields are clock/date/tick plus four count/finance scalars and eight `changes` collections. `buildObservation` returns 30 fields (lines 1208-1252), including `cashFlow` (payable wall), `opportunities`, `workOrderIds`, `pendingInputs`, `tax`, `reputation`, `capacity`, `readiness` and `crewHint`, none of which has a delta representation.

**Live-caller chain:** the contract is consumed only by `tests/unit/tools/leakage.test.ts:222-239`, which asserts `cashCents`, `navCents`, `alerts` and `events` but no `cashFlow`/`opportunity` field — so the omission is codified, not tested against.

**`--seed 1` probe:** `seam-defects.ts` (`C`) — delta top-level keys were 9; `fullFieldsWithNoDeltaRepresentation` included `cashFlow`, `opportunities`, `workOrderIds`, `pendingInputs`, `tax`, `reputation`, `capacity`, `readiness`, `fields` (when unchanged), etc.

**Impact:** even after F1 is wired, a delta-only consumer holds stale payable-wall, opportunity and input-delivery state, which are decision-relevant; `lat.md/finance.md#Obligations, tax, and bankruptcy` says the payable wall is visible every round, which a delta-only view would not preserve.

**Fix:** (1) extend `ObservationDelta` with explicit change sets or scalar snapshots for `cashFlow`, `pendingInputs`, `opportunities`, `tax` and `reputation`; (2) alternatively mark the delta `partial:true` and require clients to refresh a full view on a fixed cadence; (3) extend the leakage test to cover the new fields.

---

## F5 — Low: `get_observation` is excluded in reflection, so the day-boundary sample can fail

**File/symbol:** `src/farmbench/runner/dispatcher.ts#availableToolsForSession:482-497` — line 494 explicitly filters out `get_observation` when `sessionPhase` is `reflection`, even though line 495 admits other `get_`-prefixed and read-only tools. `#invokeToolCore:1098-1127` turns that absence into `PHASE_NOT_ALLOWED`.

**`--seed 1` probe:** `season-attempts.ts` — `get_observation` returned `ok:true` at ticks 0/365/730 but `PHASE_NOT_ALLOWED` at ticks 1095 and 1459 (both reflection); `season.ts` therefore sampled only 3 of 5 intended views.

**Impact:** an agent cannot capture a consistent after view immediately after `end_phase` into reflection, which is precisely when a row/settlement diff would be most useful.

**Fix:** remove the line 494 exclusion (or return a read-only full view in reflection), and add a test that `get_observation` succeeds in all four phases plus reflection.

---

## F6 — Low: full-view vs delta has no discriminant and the day guard ignores phase

**File/symbol:** `src/farmbench/engine/observe.ts#observationDelta:1387-1393` returns either a full `Observation` or an `ObservationDelta` based only on `previous === null` or `yearIndex`/`day` inequality; neither shape carries a `kind` tag. Phase-varying fields (`rounds`, `opportunities`) are absent from `ObservationDelta` (F4).

**Live-caller chain:** the only test consumer (`tests/unit/tools/leakage.test.ts:222,239`) duck-types with `'changes' in delta`, so ambiguity is currently accepted; there is no production caller to disambiguate.

**Impact:** a consumer cannot reliably tell which shape it received, and an evening→night pair on the same day yields a delta that omits phase-specific fields.

**Fix:** add `kind:'observation'|'delta'` to both shapes, include `phase` in the full-view guard (or carry `beforePhase`/`afterPhase`), and update the test consumer.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `observationDelta` published but has no live caller; `get_observation` always returns a full view |
| F2 | High | >100 notices ⇒ phantom `removedIds` and `noticeCountDelta` that cannot reconcile to `changes` |
| F3 | High | `navCents ?? 0` fabricates ±21,166,000-cent NAV movement when one side is undefined |
| F4 | Medium | Delta contract omits `cashFlow`, `opportunities`, `pendingInputs`, `tax`, `reputation` |
| F5 | Low | `get_observation` rejected with `PHASE_NOT_ALLOWED` in reflection phase |
| F6 | Low | No full/delta discriminant; day-only guard ignores phase |
