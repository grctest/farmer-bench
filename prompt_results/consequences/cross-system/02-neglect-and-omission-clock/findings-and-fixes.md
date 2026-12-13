# Findings and fixes

## Resolved since prior audit

The older run in this folder was read from git history as historical evidence and re-checked in current source:

| Prior id | Status | Current evidence |
|---|---|---|
| F1 bounded care ring exactly-once | **Still open** | `MAX_CARE_TASK_RECORDS = 20` (`care.ts:169`), guards `care.ts:480,500`, slice `:579` (now F2). |
| F2 `pausedDays` NaN on a missing `pausedYearIndex` | **Resolved** | [[src/farmbench/engine/scheduler/carry-over.ts#pausedDays]] now uses a `== null` guard and falls back to same-crop-year subtraction (`carry-over.ts:381-392`), so a legacy order ages instead of yielding NaN. |
| F3 neglect ledger-scoped | **Still open** | [[src/farmbench/engine/care.ts#careStatus]] (`care.ts:402-453`), `neglected: healthPenaltyPerDay > 0` (now F4). |
| F4 `daysSince` future/partial stamp | **Still open** | [[src/farmbench/engine/care.ts#daysSince]] (`care.ts:712-719`) (now F5). |
| F5 implementation-map docs absent | **Still open (coverage caveat)** | The four documents are absent from `lat.md/`; reported in README coverage caveats rather than as a clock finding. |
| NEW-01 bedding-only care ledger escapes feed/water penalty | **Still open** | `recordCareTask` writes only the stamp for the performed task (`care.ts:550-579`); `daysSinceFed` returns `null` when `lastFedYearIndex` is absent (`care.ts:318-320`) (now F6). |

One new finding (F1) and one new gate failure (F3) were added in this pass.

## Critical

None.

## High

None.

## Medium

### F1 — Vet-care neglect penalty is suppressed whenever the herd has tick feed/water reserves

- **Where**: [[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]] (`livestock-tick.ts:576-584`), [[src/farmbench/engine/care.ts#careStatus]] (`care.ts:423-425` vet component).
- **Caller chain**: `advanceHerdForTick` → `herdHasTickReserves` (`livestock-tick.ts:401-417`) → `careStatus(...).healthPenaltyPerDay`; when reserves are present `otherCarePenalty` is forced to 0.
- **Persisted before/after**: a herd with full feed/water reserves and `healthPct < 70` and `lastVetDays > 7` gains no vet penalty; `healthPct` is unchanged by care. No state is written to record the skipped penalty.
- **Ledger/NAV effect**: herd stays healthier than the omitted-vet clock implies, overstating herd value and understating eventual mortality debt.
- **Evidence class**: source-verified.
- **Fix**: decompose `careStatus` into per-task penalties and gate only the feed/water components on `herdHasTickReserves`; always apply bedding, vet and any inspection penalty. Keep the single authority so observation and tick agree.
- **Positive regression**: fed/watered herd, health 60, last vet 10 days ago → `healthPenaltyPerDay` includes 0.5 and health falls.
- **Negative regression**: fed/watered herd, fresh vet stamp → no vet penalty; feed/water reserves still prevent double-counting.

### F2 — Exactly-once care guards can be evaded by the bounded `recentTasks` ring

- **Where**: [[src/farmbench/engine/care.ts#careTaskClaimedThisTick]] (`care.ts:480`), [[src/farmbench/engine/care.ts#careTaskClaimedThisDay]] (`:500`), `MAX_CARE_TASK_RECORDS` (`:169`), slice (`:579`).
- **Caller chain**: `recordCareTask` → claim guards → health credit and cash post in the calling tool.
- **Persisted before/after**: the 21st record evicts the first, so a repeated task no longer matches.
- **Ledger/NAV effect**: duplicate same-day claim can post cash twice and apply a second health credit.
- **Evidence class**: source-verified.
- **Fix**: persist an unbounded-per-task `lastClaim` map (task → `{yearIndex, day, phase}`) on `HerdCareState`; derive both guards from it and keep `recentTasks` display-only.
- **Positive regression**: 21 distinct tasks then repeat task 1 same day → ignored, one cash post.
- **Negative regression**: next-day repeat → accepted exactly once.

### F3 — Missed waste collection is notice-only; the notice-to-comply fine has no production writer

- **Where**: `waste-system.ts:483-520` (COLLECTION_MISSED notice), `waste-system.ts:588-645` (NOTICE_TO_COMPLY fine reader).
- **Caller chain**: Night waste pass → `applications` marker `waste_collection_missed:<year>:<dueDay>` → notice push. The fine branch reads `notices.find(code === 'NOTICE_TO_COMPLY')`, but no source file creates that code (grep over `src/` finds only the constant and the read).
- **Persisted before/after**: `applications` marker and a `NoticeState` are added; `ledger`, `finance.cashCents`, standing and waste capacity are unchanged.
- **Ledger/NAV effect**: none for a missed pickup; the omission is economically invisible unless an uncontained spill or deadstock duty also exists.
- **Evidence class**: source-verified.
- **Fix**: make a missed collection accrue a persisted liability (incremental fine keyed on the due day, like the notice-to-comply path) or issue a `NOTICE_TO_COMPLY` notice with a real writer and deadline; alternatively remove the dead fine reader and document the miss as advisory.
- **Positive regression**: miss one pickup → one incremental fine/liability per due day, capped and once-keyed.
- **Negative regression**: on-time pickup → no fine; repeated Night pass on the same due day → no second charge.

## Low

### F4 — Neglect penalty is ledger-scoped, so ledger-less herds never flag `neglected`

- **Where**: [[src/farmbench/engine/care.ts#careStatus]] (`care.ts:402-453`).
- **Detail**: penalties require non-null ages; opening herds have no care ledger. `reasons` can include `feed_reserve_empty` while `neglected` stays false. In-code comments call this intentional to keep scored outputs unchanged.
- **Evidence class**: source-verified.
- **Fix**: derive a starvation flag from reserves/health episode, or seed an opening care ledger, and assert it in observation.
- **Positive regression**: empty reserve, no ledger → `neglected=true`.
- **Negative regression**: healthy ledger-less herd → `neglected=false`.

### F5 — `daysSince` does not clamp a future-dated or partial care stamp

- **Where**: [[src/farmbench/engine/care.ts#daysSince]] (`care.ts:712-719`).
- **Detail**: a future stamp yields a negative age that disables every `> threshold` penalty; a partial pair returns `null`, same effect.
- **Evidence class**: source-verified (needs corrupt/restored state).
- **Fix**: `Math.max(0, ...)`, treat a partial pair as 0 days (or reject at the writer), and add an invariant that care stamps never exceed the clock.
- **Positive regression**: future stamp → 0 days, penalty evaluated.
- **Negative regression**: normal stamp → unchanged.

### F6 — A care ledger without feed/water stamps escapes the feed/water penalty

- **Where**: [[src/farmbench/engine/care.ts#recordCareTask]] (`care.ts:550-579`), `daysSinceFed` (`care.ts:318-320`), `careStatus` (`:410-421`).
- **Detail**: a bedding-only chore creates `herd.care` but leaves `lastFedYearIndex`/`lastWaterCheckYearIndex` absent; `daysSinceFed` then returns `null` and the feed/water penalties are skipped even with empty reserves.
- **Evidence class**: source-verified.
- **Fix**: seed all core stamps when the care ledger is first created (or treat a missing stamp as overdue), and add an invariant that a present `herd.care` has complete stamp pairs.
- **Positive regression**: bedding-only ledger + empty feed reserve → feed penalty and `neglected=true`.
- **Negative regression**: complete fresh stamps → no penalty.
