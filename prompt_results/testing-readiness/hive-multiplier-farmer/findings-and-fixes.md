# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/testing_prompts/28-hive-multiplier-farmer.md`.

Evidence: `runtime-probed` at seed 1 plus `source-verified`. The
identity-conservation checks all pass: no high or medium severity defect was
found. The three low-severity items below are hardening nits, not exploitable
bypasses.

## Findings, ranked by severity

### 1. Low — Withdrawal half of the `LABEL_VIOLATION` guard in `manageBeesSplit` is unreachable dead code

`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesSplit`
(line 977) calls `splitGate(source, state.clock.ticks, rules)` at line 1033.
`splitGate` (`src/farmbench/engine/apiary-gates.ts#splitGate`, line 93) already
blocks any colony whose `honeyWithdrawalUntilTick > ticks` and returns
`VALIDATION_ERROR` with the blocker `"colony is inside a treatment withdrawal"`.
The later guard at lines 1055–1067 tests

```ts
source.miteTreatment !== undefined ||
  (source.honeyWithdrawalUntilTick ?? 0) > state.clock.ticks
```

so its withdrawal clause can never be the first rejection: a withdrawn colony
has already exited at line 1033. Runtime probe confirms the withdrawn split
returns `VALIDATION_ERROR` (not `LABEL_VIOLATION`).

Fix: in `manageBeesSplit`, keep only the `miteTreatment` condition (mite
treatment does not set a honey withdrawal) and change the reason string to
`cannot split a colony during mite treatment`. If `LABEL_VIOLATION` is the
intended code for withdrawal, move the `honeyWithdrawalUntilTick` check ahead
of the `splitGate` call instead of leaving two overlapping guards.

### 2. Low — Split-recovery window opens one tick before its published "until day"

`src/farmbench/engine/apiary-gates.ts#splitGate` blocks with
`entry.lastSplitTick > ticks` (line 119) while the blocker text says
`colony is inside split recovery until day <lastSplitTick day>`. The writer
(`registry-livestock-bees-actions.ts#manageBeesSplit`, lines 1156 and 1170)
stores `lastSplitTick = splitRecoveryUntilTick(...)`, i.e. the *first* allowed
tick. Probe: split at day 120 → `lastSplitTick = 576` → blocker says
"until day 145"; at `ticks = 576` (day 145) the gate is already `ready: true`.
This is a strict-boundary wording mismatch, not an early re-open.

Fix: either compare `entry.lastSplitTick >= ticks` in `splitGate` (and leave
the stored tick) or reword the blocker to
`split recovery completes on day ${day}` so the message and predicate agree.
Keep the "season recovery" guard (`day > 365 - recoveryDays`) as is.

### 3. Low — Observation and alert paths call `splitGate` without catalog recovery rules, duplicating the 25-day fallback

`src/farmbench/engine/observe-views.ts:6790-6791` (`get_apiary_quality`
projection) and `src/farmbench/engine/bees.ts:1055` (`apiaryAlerts`) call
`splitGate(entry, clock.ticks)` with no `rules` argument, so they use
`SPLIT_RECOVERY_DAYS` (25). The handler passes
`context.catalog.apiary.colony` (also 25 today). If the catalog value ever
changes, the advertised `splitReady`/`splitBlockers` and the handler gate will
disagree, breaking the "advertised split is executable" contract documented in
`lat.md/livestock.md#Apiary`.

Fix: resolve `requeening_recovery_days` from the loaded catalog in the
observation builder and pass it into `splitGate`, or export a tiny shared
resolver in `apiary-gates.ts` that takes the optional catalog rule and defaults
to `SPLIT_RECOVERY_DAYS`; call it from both the handler and the read paths.

## Confirmed-correct behaviours (no finding)

- `splitGate` refuses `healthPct < SPLIT_MIN_HEALTH_PCT` (50) and an open
  withdrawal; the handler leaves apiary and inventory untouched
  (`runtime-probed`).
- `lastSplitTick` blocks an immediate second split and clears after the
  recovery window (`runtime-probed`).
- `allocateColonyId`/`withColonyHighWater` never reuse or lower the persisted
  high-water id after a disposal or a day-365 winter loss; duplicate ids and a
  high-water mark behind a live id both throw in `assertStateInvariants`
  (`runtime-probed`).
- Readiness is state-derived; the dispatcher schema rejects `splitReady`
  caller flags (`runtime-probed`).
- A zero-population colony earns `0` effective hives and no harvestable honey
  (`runtime-probed`).

## Implementation status (2026-12-31)

All three findings below are implemented and verified in the current tree.
No finding remains partially implemented or deferred.

### 1. Low — Withdrawal half of the `LABEL_VIOLATION` guard in `manageBeesSplit` is unreachable dead code

Status: **Implemented and verified**.

- Files/symbols changed:
  `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesSplit`.
  The `LABEL_VIOLATION` guard now tests only
  `source.miteTreatment !== undefined` and reports
  `cannot split a colony during mite treatment`; the withdrawal clause is gone
  because `splitGate` already refuses an open withdrawal first.
- Evidence: regression test
  `HB-14 withdrawal and mite-treatment split guards stay distinct` in
  `tests/unit/entity-readiness/animals-honey-bees.test.ts`. A withdrawn colony
  returns `SPLIT_NOT_READY` with blocker
  `colony is inside a treatment withdrawal` and unchanged state; a
  mite-treatment-only colony returns `LABEL_VIOLATION` with the new reason.
- Intentional behaviour change: the `LABEL_VIOLATION` reason string no longer
  mentions withdrawal (withdrawal is reported by the shared split gate).

### 2. Low — Split-recovery window opens one tick before its published "until day"

Status: **Implemented and verified**.

- Files/symbols changed: `src/farmbench/engine/apiary-gates.ts#splitGate`. The
  blocker text now reads
  `split recovery completes on day <lastSplitTick day>`, which matches the
  `lastSplitTick > ticks` predicate (the stored tick is the first allowed
  tick). `splitRecoveryUntilTick` and the season-recovery guard are unchanged.
- Evidence: regression test
  `HB-15 split recovery blocker names its completion day and reopens on it`.
  A day-120 split stores `lastSplitTick = 576` (day 145); the immediate retry
  reports `split recovery completes on day 145` and does not say `until day`;
  `splitGate` at exactly tick 576 is `ready: true`.
- Intentional behaviour change: blocker wording only; timing is unchanged.

### 3. Low — Observation and alert paths call `splitGate` without catalog recovery rules, duplicating the 25-day fallback

Status: **Implemented and verified**.

- The tree already routes catalog rules into every `splitGate` caller:
  `src/farmbench/engine/observe-views.ts` (`projectApiaryBlocks` resolves
  `observationCatalogBundle()?.apiary.colony ?? shippedApiaryCatalog.colony`),
  `src/farmbench/engine/bees.ts#apiaryAlerts` (called with
  `observationCatalogBundle()?.apiary.colony`), and
  `src/farmbench/tools/registry/foundation.ts` (`get_apiary_quality`). The
  `apiaryAlerts` parameter type now explicitly declares
  `requeening_recovery_days?: number` so a catalog recovery override cannot be
  dropped silently.
- Evidence: regression test
  `HB-16 read paths and handler agree on the catalog recovery window`. With
  `requeening_recovery_days = 40`, a day-120 split stores recovery until day
  160; at day 150 `apiaryAlerts` emits no split alert and the handler returns
  `SPLIT_NOT_READY` with `split recovery completes on day 160`; at day 161 the
  alert is emitted again.
- Intentional behaviour change: none beyond the explicit alert-rule type.
