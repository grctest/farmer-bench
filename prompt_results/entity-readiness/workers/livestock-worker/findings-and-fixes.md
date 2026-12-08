# Findings and fixes - livestock worker

Severity scale from the audit brief. All findings are **source-verified** in the current tree.

## LW-01 - Night-work exposure is never cleared after recovery

- **Severity:** Medium (confirmed)
- **Evidence:** source-verified
- **Re-verified:** `src/farmbench/engine/labor-system.ts:897-916` (enhancement pass) - the only
  reads of `nightWorkExposure` are `:720` and `:901`; the only write is
  `src/farmbench/tools/registry/labor.ts:1375`. No path resets it, and `:914-916` only decrements
  `nightWorkRecoveryDays`. The `nightWorkAllowed` gate at `:900-902` stops charging while night work
  is closed but does not clear the stored counter.
- **Where:** `src/farmbench/tools/registry/labor.ts:1373-1378` (increment),
  `src/farmbench/engine/labor-system.ts:96-109` (fatigue debit),
  `src/farmbench/engine/labor-system.ts:897-916` (recovery).
- **Why it matters:** `nightWorkExposure` increments on every `night_check`/`lambing_watch` but no
  code path ever resets it. Recovery only decrements `nightWorkRecoveryDays`, while
  `nightFatigueAfterRecovery` keeps charging `5 * nightWorkExposure` every Night. After three
  muster nights the hand takes `+15` fatigue against `-12` recovery forever, so the advertised
  "recovery path the next day" cannot restore baseline and a hard-working livestock hand
  permanently drifts toward the 90-point availability cutoff.
- **Exact fix:** in `labor-system.ts` where a recovery night is consumed (`:914-916`), also clear
  the exposure that was paid for, e.g. `{ nightWorkRecoveryDays: remaining, ...(remaining === 0 ? { nightWorkExposure: 0 } : {}) }`,
  or decrement `nightWorkExposure` by one per recovery night. Keep `NIGHT_WORK_FATIGUE_PER_CHORE`
  as the per-outstanding-chore rate.
- **Improved fix (enhancement pass):** also clear or decrement the parallel
  `workerSeams[].nightExposureCount` (NEW-01) in the same transition, so the observed counter cannot
  stay stale after `nightWorkExposure` is fixed. Decide explicitly whether the debit is per
  outstanding chore (decrement one per recovery night) or a one-night spike (clear when
  `nightWorkRecoveryDays` reaches 0); the current code leaves both at their high-water mark.
- **Positive regression:** assign one `night_check`; next Night fatigue = prior + 5 - 12; after the
  recovery night `nightWorkExposure === 0` and the following Night charges no night debit.
- **Negative regression:** assign three `night_check` tasks in one day; the debit is
  `3 * 5` that Night, and it must fall by one chore's worth per recovery night, never persist at
  `15` indefinitely.

## LW-02 (Medium, scope corrected) - A blocked standing duty is marked done and skipped for the whole interval

- **Severity:** Medium
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/workforce.ts:671-706` (`careTaskBlocker` branch in
  `advanceStandingDuties`), and `:788-803` (rolled attendance branch).
- **Why it matters:** when the assigned hand is unavailable or unqualified, the code records a
  `no_show` completion **and** advances `lastDoneYearIndex/lastDoneDay` to today. The duty then looks
  freshly completed and will not retry until `intervalDays` elapse (up to 30), even though no care
  was recorded. A one-day fatigue block on a 30-day vaccinate/ bedding roster silently loses a
  month of welfare work.
- **Scope correction (enhancement pass, source-verified):** the same `lastDone` stamp also happens
  when attendance itself rolls `no_show` or `late` at `workforce.ts:788-803`; a late duty records
  care (`:716-718`) but a rolled `no_show` records no care and still consumes the interval. The fix
  below must cover both branches, not only the blocker branch.
- **Exact fix:** in the blocker branch do not stamp `lastDone`; keep the duty overdue (or stamp a
  separate `lastAttempt` field) so the next morning retries, and let `standingDutyAlerts` keep
  reporting it. Optionally set a bounded retry-after so a permanently unqualified roster still
  alerts instead of looping every tick.
- **Improved fix (enhancement pass):** apply the same rule to the rolled-`no_show` branch at
  `workforce.ts:788-803` (stamp `lastAttempt`, not `lastDone`, when no care was recorded), and keep
  `late` stamping `lastDone` because care was recorded at `:716-718`.
- **Positive regression:** block a rostered hand by fatigue; next day, after rest, the same duty
  executes and stamps `lastDone` only then.
- **Negative regression:** a 30-day vaccinate duty blocked once must still be overdue the next day
  (not silently satisfied), and `gaps`/alerts must still name it.

## LW-03 - A herd-less standing duty pays hours but never touches herd care

- **Severity:** Medium (confirmed)
- **Evidence:** source-verified
- **Re-verified:** `src/farmbench/engine/workforce.ts:716-718` and `:901-927` (enhancement pass) -
  `dutyHoursForWorkerOnDay` counts every non-`no_show` completion regardless of `herdId`, and
  `src/farmbench/engine/labor-system.ts:730,749-753` feeds those hours into `updateWorkerDay` pay.
  `setStandingDuty` still accepts a herd-less care duty (`workforce.ts:302-344`).
- **Where:** `src/farmbench/engine/workforce.ts:716-718` (`if (status !== 'no_show' && duty.herdId !== undefined) next = recordCareTask(...)`),
  accepted herd-less duty at `:302-344`.
- **Why it matters:** `setStandingDuty` makes `herdId` optional, and the roster succeeds without
  it. On execution the attendance is logged and hours are paid, but no herd's `lastBeddingDay`,
  feed reserve or health changes. An agent that books `bedding` at farm level sees a green roster
  while bedding age keeps rising past 7 days and the welfare penalty keeps accruing. This violates
  "the specific chores reach real herd state".
- **Exact fix:** for care tasks that mutate herd state, require `herdId` in `setStandingDuty`
  (return `VALIDATION_ERROR` with `enablingTool: get_herd_status`), or fan the duty out across all
  herds and record care per herd. Do not accrue duty hours when no herd was served.
- **Positive regression:** `bedding` duty with `herdId=H-1` refreshes that herd's `lastBeddingDay`
  and `beddingAgeDays` drops to 0.
- **Negative regression:** a `bedding` roster with no herd must be rejected (or must update every
  herd); it must never report success while `beddingAgeDays` is unchanged and wages are paid.

## LW-04 (Low, corrected) - Standing duties run in the Night pass but are attributed to the morning phase

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/workforce.ts:134` (the `phase` field on the duty record) and
  `:353` (`phase: 'morning'` when the duty is created), `src/farmbench/engine/delegation.ts:424`
  (`advanceStandingDuties` inside the Night advance called from
  `src/farmbench/engine/labor-system.ts:495,621`).
- **Why it matters:** the duty is executed at Night but recorded as a morning chore. It receives no
  night premium and adds no `night_work` exposure. That makes the stored `phase` field cosmetic and
  lets genuinely unsocial roster work escape the night-exposure accounting that
  `night_check`/`lambing_watch` pay.
- **Correction (enhancement pass):** the original text said the completion record is stamped with
  the Night clock phase. `DutyCompletionRecord` (`workforce.ts:138-145`) has no `phase` field; it
  records only `yearIndex`/`day`/`status`. The accurate defect is that the duty's declared `phase`
  is always `'morning'` while execution happens in the Night advance.
- **Exact fix:** either run the duty round in the morning phase it declares, or keep the Night run
  and stamp `phase: 'evening'`/night plus `nightPremiumMultiplier` and night exposure for duties
  actually worked at Night.
- **Positive regression:** a duty worked at Night records the Night phase and, if night work, shows
  night premium/exposure in payroll.
- **Negative regression:** a morning-executed duty must not be stamped with the Night phase.

## New findings (enhancement pass)

## NEW-01 - Two parallel night-exposure counters; the observed one is write-only and never cleared

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/tools/registry/labor.ts:1353-1361` (writes
  `workerSeams[].nightExposureCount`), `src/farmbench/tools/registry/labor.ts:1373-1378` (writes
  `WorkerState.nightWorkExposure`), `src/farmbench/engine/observe-views.ts:3096-3097` (reports both),
  `src/farmbench/engine/labor-system.ts:901-911` (fatigue reads only `nightWorkExposure`).
- **Why it matters:** every night chore increments two counters, but nothing ever reads or resets
  `nightExposureCount` outside the observation view. The observation therefore publishes a number
  that has no effect on fatigue and can diverge from the counter that does: the seam counter also
  increments for `W-owner` (the `workerBearsNight` guard at `:1352` applies only to
  `nightWorkExposure`), and any future fix that clears `nightWorkExposure` (LW-01) leaves the
  displayed seam counter stale forever. An agent reading the worker view can be told it has night
  exposure when the fatigue path charges none, and vice versa.
- **Fix:** keep one counter. Either delete `nightExposureCount` and have the observation read
  `worker.nightWorkExposure`, or make the seam counter the sole authority and have
  `nightFatigueAfterRecovery` consume it, with the same reset rule as LW-01.
- **Positive regression:** after a night chore and a full recovery night both the observed count and
  the fatigue debit return to 0.
- **Negative regression:** the owner's night chore must not make the observation claim a
  hired-hand exposure that no fatigue path charges.

## Enhancement pass summary

- LW-01 - **confirmed** (Medium). Re-verified `labor-system.ts:897-916`, `labor.ts:1375`.
- LW-02 - **corrected** (Medium, scope): the interval-skip also occurs on rolled `no_show`, not only
  on the blocker branch (`workforce.ts:788-803`).
- LW-03 - **confirmed** (Medium). Re-verified `workforce.ts:716-718`, `:901-927`.
- LW-04 - **corrected** (Low, wording): the completion record has no phase field; the defect is the
  always-`morning` duty phase versus Night execution (`workforce.ts:134,353`).
- NEW-01 - **new** (Low): parallel write-only night-exposure counter (`labor.ts:1353-1361`,
  `observe-views.ts:3096`).
- No finding was invalidated. No runtime probe was performed; all dispositions are source-verified.
