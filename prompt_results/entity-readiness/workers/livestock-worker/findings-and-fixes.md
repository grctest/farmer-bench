# Findings and fixes - livestock worker

Severity scale from the audit brief. All findings are **source-verified** in the current tree.

## LW-01 - Night-work exposure is never cleared after recovery

- **Severity:** Medium
- **Evidence:** source-verified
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
- **Positive regression:** assign one `night_check`; next Night fatigue = prior + 5 - 12; after the
  recovery night `nightWorkExposure === 0` and the following Night charges no night debit.
- **Negative regression:** assign three `night_check` tasks in one day; the debit is
  `3 * 5` that Night, and it must fall by one chore's worth per recovery night, never persist at
  `15` indefinitely.

## LW-02 - A blocked standing duty is marked done and skipped for the whole interval

- **Severity:** Medium
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/workforce.ts:671-706` (`careTaskBlocker` branch in
  `advanceStandingDuties`).
- **Why it matters:** when the assigned hand is unavailable or unqualified, the code records a
  `no_show` completion **and** advances `lastDoneYearIndex/lastDoneDay` to today. The duty then looks
  freshly completed and will not retry until `intervalDays` elapse (up to 30), even though no care
  was recorded. A one-day fatigue block on a 30-day vaccinate/ bedding roster silently loses a
  month of welfare work.
- **Exact fix:** in the blocker branch do not stamp `lastDone`; keep the duty overdue (or stamp a
  separate `lastAttempt` field) so the next morning retries, and let `standingDutyAlerts` keep
  reporting it. Optionally set a bounded retry-after so a permanently unqualified roster still
  alerts instead of looping every tick.
- **Positive regression:** block a rostered hand by fatigue; next day, after rest, the same duty
  executes and stamps `lastDone` only then.
- **Negative regression:** a 30-day vaccinate duty blocked once must still be overdue the next day
  (not silently satisfied), and `gaps`/alerts must still name it.

## LW-03 - A herd-less standing duty pays hours but never touches herd care

- **Severity:** Medium
- **Evidence:** source-verified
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

## LW-04 - Standing duties run in the Night pass but are attributed to the morning phase

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/workforce.ts:134` (`phase: 'morning'` on the duty record),
  `src/farmbench/engine/delegation.ts:424` (`advanceStandingDuties` inside the Night advance).
- **Why it matters:** the duty is executed at Night but recorded as a morning chore. It receives no
  night premium and adds no `night_work` exposure, while the completion record is stamped with the
  Night clock phase. That makes the stored `phase` field cosmetic and lets genuinely unsocial
  roster work escape the night-exposure accounting that `night_check`/`lambing_watch` pay.
- **Exact fix:** either run the duty round in the morning phase it declares, or keep the Night run
  and stamp `phase: 'evening'`/night plus `nightPremiumMultiplier` and night exposure for duties
  actually worked at Night.
- **Positive regression:** a duty worked at Night records the Night phase and, if night work, shows
  night premium/exposure in payroll.
- **Negative regression:** a morning-executed duty must not be stamped with the Night phase.
