# Findings and fixes

## Resolved since prior audit
No prior audit exists for this prompt id (`prompt_results/consequences/cross-system/02-...` was absent
before this run). Nothing to resolve or re-open. Related enterprise audits live under separate prompt ids
and were not folded in.

## Critical
None.

## High

### F1 — Exactly-once care clock can be evaded by the bounded `recentTasks` ring
- **Where**: `src/farmbench/engine/care.ts#MAX_CARE_TASK_RECORDS` (`:169`), `#careTaskClaimedThisTick` (`:480`), `#careTaskClaimedThisDay` (`:500`), `recentTasks` slice (`:579`).
- **Caller chain**: `recordCareTask` → claim guards → `healthPct` credit; the care tool posts cash around the same call.
- **Persisted before/after**: before, 20 recent records; after the 21st, the earliest is dropped so a repeated task no longer matches.
- **Ledger/NAV effect**: a duplicate chore can post cash twice and apply a second health credit within one day, erasing multi-day debt.
- **Evidence class**: source-verified.
- **Fix**: persist a per-task `lastClaim: {yearIndex, day, phase}` map on `HerdCareState` and derive both guards from it; keep `recentTasks` display-only.
- **Positive regression**: record 21 distinct care tasks, then repeat task #1 same day → repeat ignored, no credit.
- **Negative regression**: next-day repeat of task #1 → accepted exactly once.

## Medium

### F2 — `pausedDays` yields NaN when `pausedYearIndex` is missing but `pausedDay` is set
- **Where**: `src/farmbench/engine/scheduler/carry-over.ts#pausedDays` (`:376-393`).
- **Caller chain**: `autoResumeDecision` → `pausedDays` → `isPastAutoCancelThreshold`.
- **Persisted before/after**: no write; the read returns `NaN`, so `daysPaused >= cap` is false.
- **Ledger/NAV effect**: a legacy/corrupt order never auto-cancels and can hold a machine/operator slot indefinitely.
- **Evidence class**: source-verified (current writers set both fields together, `work-orders.ts:800-801`, so this needs legacy/restored state).
- **Fix**: treat `undefined` like `null` and fall back to the same-crop-year subtraction when `pausedYearIndex` is absent.
- **Positive regression**: `{pausedDay: 10, pausedYearIndex: undefined}` at day 40 → 30 days, cancelled.
- **Negative regression**: normal `{pausedDay: 10, pausedYearIndex: 0}` at day 15 → 5 days, not cancelled.

### F3 — Neglect flag is ledger-scoped; ledger-less herds with empty reserves are not "neglected"
- **Where**: `src/farmbench/engine/care.ts#careStatus` (`:402-453`).
- **Caller chain**: `herdIsNeglected` (`species-husbandry.ts:693`) and `healthPenaltyPerDay` (`livestock-tick.ts:578`, `livestock-welfare.ts:172`).
- **Persisted before/after**: no write; the derived status omits penalties because stamps are null.
- **Ledger/NAV effect**: an opening herd can be starving (reasons include `feed_reserve_empty`) without the neglect/welfare penalty that a ledgered herd would carry.
- **Evidence class**: source-verified (in-code comments call this intentional opt-in).
- **Fix**: derive a starvation/welfare flag from reserves and health episode independently of the care ledger, or seed an opening care ledger.
- **Positive regression**: ledger-less herd, zero feed reserve → `neglected=true`, reason `feed_reserve_empty`.
- **Negative regression**: healthy ledger-less opening herd → `neglected=false`.

## Low

### F4 — `daysSince` does not clamp a future-dated stamp
- **Where**: `src/farmbench/engine/care.ts#daysSince` (`:711-719`).
- **Detail**: a stamp newer than the clock returns a negative age, which disables every `> threshold` penalty.
- **Evidence class**: source-verified.
- **Fix**: `Math.max(0, clockOrdinal - stampOrdinal)` plus an invariant that care stamps never exceed the clock.
- **Positive regression**: future stamp → 0 days, penalty still evaluated.
- **Negative regression**: normal stamp → unchanged.

### F5 — Implementation-map documents named by the contract are absent
- **Where**: `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`.
- **Detail**: absent from this checkout.
- **Evidence class**: committed-artifact.
- **Fix**: restore them or update the contract's map.
- **Positive regression**: `lat check` resolves the links.
- **Negative regression**: n/a (documentation only).
