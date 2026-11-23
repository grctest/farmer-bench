# Information-staleness farmer — readiness audit index

Scope: one narrow systems lens — **are stale advice, imagery and letters flagged before expiry, with an enabling tool that refreshes them?** The audit adopts a `--seed 1` agent playing a 365-day season through the public dispatcher, lets records age, and checks whether each alert fires *before* the record expires and names a callable refresh tool. It does not audit broad farm profitability, sensor/subscription internals, or farm home life and succession. Suspected seam under test: `infoNotExpired` may never gate the three artifacts, and `imageryAlerts` may only fire after expiry, so the warning cannot change a decision.

## Probe setup

All observed results were produced by running a working Bun with a unique `FARMBENCH_DATA_DIR`. No live model provider was invoked; the probe drives `createRun` → `createSession` → `invokeTool` only. A parallel agent left a transient extra `}` in `src/farmbench/engine/soil-grading.ts` (mtime 05:47 UTC); the final probe therefore ran from a byte-for-byte copy of `src/` at `/tmp/opencode/fb-mirror` after that file was repaired at 05:49 UTC. The probe script and its raw JSON are included under `probes/`.

| Probe | Command | Observed |
|---|---|---|
| Smoke (env check) | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, terminal hash `e4f7b0d0…` |
| Orientation | `probe-staleness-seed1.ts` → `get_observation` on fresh `createRun({seed:'1'})` | `observationOk: true`, 31 keys, `initialAlertCount: 0`, 5 deadlines, 3 imagery tools + 5 info tools, all 7 rumour `stale` flags `false` |
| Dating primitives | `infoDate`/`addInfoDays`/`offsetInfoDays`/`compareInfoDates`/`infoNotExpired` (same probe) | `addInfoDays(0,360,+10) = {1,5}`; `offsetInfoDays(0,3,-5) = {0,1}` (clamped); `compareInfoDates` −1/0 correct; `infoNotExpired` true at expiry day 15, false at day 16 |
| Imagery lifecycle | `order_imagery {fieldId:'F-001', productId:'satellite_ndvi'}` then 18-day dispatcher walk | ordered day 1, `validUntilDay: 15`; alerts `0` on days 1–15, `1` from day 16; alert shape `{id,kind,message,severity}` with **no** `requires`/`enablingTool`; `PRECONDITION_FAILED` from day 16 |
| Enabling tool | `soil_test {samplingMode:'precision_grid'}` → `order_imagery` → `apply_imagery_prescription` at day 27 | 3 zones created; fresh order `IMG-F-001-0-27-2` valid to day 41; prescription `OK`, `variableIrrigation` from `null` → 3 zone factors `0.84` |
| Advice | `get_advice {source:'crop_consultant'}` | `observedAt: {0,17}` (lag 1 from day 18); `infoNetworkKeys: ['adviceVisits','knowledgeFlags','rumours']` — no dated advice record or expiry |
| Letters | `manage_mail {action:'receive'|'open'|'route'}` at days 18→27 | first letter arrival day 23, due day 26; alert `null` before arrival, `medium` at arrival, `high` at/after due; `routedTo:'test_forage'`, `matchesRequired:true`, `dispatched:null` |
| Work-order contrast | focused `get_observation` before/after a successful `apply_imagery_prescription` | `workOrderCount: 0 → 0`, `workOrderIds: [] → []`, while `variableIrrigation` changed to 3 zone factors |
| 365-day year | dispatcher walk to `day 365` (ticks 1456) | `preExpiryAlertDays: 0`, `daysWithStaleAlert: 338`, 2 stale orders still alerting at day 365, no work order or settlement change attributable to flagging |

Probe script: [`probes/probe-staleness-seed1.ts`](probes/probe-staleness-seed1.ts). Raw output: [`probes/out-seed1.json`](probes/out-seed1.json).

## Stage documents

1. [Orientation](01-orientation.md) — what the agent sees about dated records, expiry and enabling tools.
2. [Dating primitives](02-dating-primitives.md) — `addInfoDays`, `offsetInfoDays`, `compareInfoDates`, `infoDate` across the 365-day clock.
3. [Expiry check](03-expiry-check.md) — `infoNotExpired` live callers and whether expiry gates use.
4. [Pre-expiry imagery alerts](04-preexpiry-imagery-alerts.md) — when `imageryAlerts` actually fires.
5. [Enabling tool](05-enabling-tool.md) — whether alerts name a callable refresh tool that mutates state.
6. [Advice and letters](06-advice-and-letters.md) — whether those artifacts follow the imagery schedule.
7. [Decision effect](07-decision-effect.md) — whether refreshing changes a work order or settled outcome.
8. [Evidence and settlement](08-evidence-and-settlement.md) — observable evidence from a fixed-seed 365-day year.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `imageryAlerts` fires only *after* `validUntilDay` (0 pre-expiry days in the seed-1 year) and the alert names no enabling tool; `PRECONDITION_FAILED` closes the prescription path once it fires.
2. **Critical** — `infoNotExpired` has no caller in the advice/imagery/letters chain; its only live callers are the out-of-scope sensor and subscription filters.
3. **High** — advice has no expiring stored record, every briefing rumour's `stale` flag is structurally `false`, and letters bypass `info-state.ts` with intent-only routing.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (per the prompt's section 1). Primary anchors: `lat.md/information-programs.md#Information dating:39-43`, `lat.md/information-programs.md#Advice and rumours:7-11`, `lat.md/information-programs.md#Physical letters and light triage:45-49`, `lat.md/crops.md#Precision imagery and decision support:69-73`, `lat.md/tools.md#Observations:19-25`, `lat.md/tool-domains.md#Schema fallbacks:31-35`, `lat.md/tool-catalog.md#Observation and memory:7-11`, `lat.md/core-primitives.md#Calendar:25-29`, `lat.md/land-water#Farm utilities:51-57`.
