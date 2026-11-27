# Observation-delta-integrity farmer — readiness audit index

Scope: one narrow systems lens — **does `observationDelta` report only real notice/work-order/cash changes that reconcile to `buildObservation`?** The audit adopts an agent playing a fixed `--seed 1` 365-day season, calls `get_observation` through the dispatcher before and after a cash-and-notice-producing action, feeds both observations to `observationDelta` offline, and reconciles every count and currency delta against the `changes` sets. It does not audit broad farm profitability, home life, succession, or unrelated tech trees.

## Probe setup

All observed results below came from actual runs against the live tree, never from a live model provider. Bun was the working binary at `/workspace/.tools/bun`; every probe exported `PATH="/workspace/.tools:$PATH"` and a unique `FARMBENCH_DATA_DIR=/tmp/opencode/probe-observability-11`. Probe scripts were written only under `/tmp/opencode/probe-observability-11/` (no edits to `src/`, `tests/`, `lat.md/`, or code). The original probes parsed cleanly. A later re-run hit a transient concurrent edit in `src/farmbench/engine/observe.ts` (duplicate `const activeEvents` at lines 871 and 1348, introduced after the probes); per policy the tree was **not** edited by this audit. Re-running the key reconciliation against the clean snapshot at `/tmp/opencode/farmbench-mirror` reproduced identical values (`noticeCountDelta:1`, `workOrderCountDelta:1`, `financeDelta:{cashCents:-30,navCents:-30}`, same change ids), so the recorded results are stable.

| Probe | Command | Observed |
|---|---|---|
| Environment check | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced:4`, clock day 2 morning, state hash `e4f7b0d0…` |
| Opening state / action scan | `bun /tmp/.../explore2.ts`, `explore3.ts` | seed 1: single field `F-001`, cash `10,000,000`, notices `0`, work orders `0`; `plant_field` OK → cash `−30`, `WO-001` active; `open_incident` OK → `+1` notice; `join_coop` OK → cash `−100,000` |
| **Delta reconciliation** | `bun /tmp/.../delta-reconcile.ts` | before/after both day 1 morning; `noticeCountDelta:1` vs `changes.notices.added:['NOTICE-INC-0-1-816000']`; `workOrderCountDelta:1` vs `changes.workOrders.added:['WO-001']`; `financeDelta:{cashCents:-30,navCents:-30}` matches `buildObservation` exactly; no-change emits **no** deltas; new day returns full view |
| Seam defects | `bun /tmp/.../seam-defects.ts` | 150→151 notices ⇒ `noticeCountDelta:1` but `removedIds:['N-0050']` **still in state**, naive `added−removed = 0`; `navCents ?? 0` emits `+21,166,000` / `−21,166,000` when one side is undefined; `get_observation` carries **no** delta fields |
| 365-day season | `bun /tmp/.../season.ts` | 1460 phases advanced, final clock year 1/day 1/morning; notices in state peak at **205**, observed notices capped at **100**; `deltaFieldHits:0` on every successful observation |
| Reflection-phase check | `bun /tmp/.../season-attempts.ts` | `get_observation` OK at ticks 0/365/730; `PHASE_NOT_ALLOWED` at ticks 1095/1459 (reflection) |
| Static caller scans | `grep -rn observationDelta src/ scripts/` / `tests/` | only `public/engine-core.ts:107`, `public/engine.ts:655`, `api-manifest.json:675`, and `tests/unit/tools/leakage.test.ts:222,239` — **no live production caller** |

Probe scripts are summarized in the stage docs with their exact observed values; no report value was hand-authored.

## Stage documents

1. [Tool exposure](01-tool-exposure.md) — `get_observation` registration, dispatcher routing, and seed-1 reachability; absence of a delta tool.
2. [Baseline view](02-baseline-view.md) — the before observation and its notice/work-order/cash/debt/NAV fields.
3. [State mutation](03-state-mutation.md) — a seed-1 action batch that produces a notice, a work-order change, and a cash movement.
4. [After view](04-after-view.md) — same-day/phase capture and whether delta mode is actually selected.
5. [Count reconciliation](05-count-reconciliation.md) — `noticeCountDelta`/`workOrderCountDelta` vs the `changes` id sets, including the >100-notice cap case.
6. [Currency reconciliation](06-currency-reconciliation.md) — `financeDelta` vs `buildObservation` finance fields and the `navCents ?? 0` fallback.
7. [No-change and new day](07-no-change-and-new-day.md) — unchanged observation yields no deltas; a new day yields the full view.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence and whether settlement reaches the agent's view.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `observationDelta` is published in the public API but has no live caller; `get_observation` always returns a full view, so no agent ever sees `noticeCountDelta`, `workOrderCountDelta`, or `financeDelta`.
2. **High** — notice cap/count asymmetry: with >100 notices, `changes.notices.removedIds` reports notices that still exist in state and `added − removed` no longer equals `noticeCountDelta` (reached by day 92 of a real seed-1 season).
3. **High** — `financeDelta` computes NAV with `(navCents ?? 0)` on each side, fabricating a ±21,166,000-cent movement when either side is undefined.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (test docs, `plans/`, `deferred/`, `lat.md/.cache/**` excluded). Primary anchors: `lat.md/tools.md#Observations` (what `buildObservation` projects and that notice volume is capped), `lat.md/runner-internals.md#Observation and result caching` (`cachedObservation` identity cache), `lat.md/finance.md#Night settlement` (ordered nightly cash/debt/NAV movements), `lat.md/finance-night.md#Transfers and compliance` (`statusNoticesNight` notice production), `lat.md/tool-catalog.md#Observation and memory`, `lat.md/simulation.md#Phase clock`, `lat.md/state-model.md#NAV views`, `lat.md/design-decisions.md#Hash order` (`buildObservation` sorting). Note: `observationDelta`, `ObservationDelta`, and the three delta fields are **not documented in any non-test lat.md doc** even though they are public exports — a grounding gap recorded in F1.
