# Findings and fixes - owner hours and ancillary income

**Verdict: READY-WITH-GAPS** - 1 high, 2 medium, 3 low.
**Evidence:** all findings are **source-verified** in the current checkout.
**Runtime evidence: none** - the fixed-seed dispatcher probe was skipped per
operator instruction; no tests were run and no live model provider was called.
Line numbers are from the files as read in this checkout.

Severity reflects the lens: "off-farm wages and custom-work income must respect
the published owner-hour limit, while owner fatigue stays an operational
workload signal."

## Scope guardrails (applied)

- Wage eligibility is governed **only** by owner hours and the 12-hour
  `ownerHourConflict` check. Worker injury and illness remain hired-labour
  staffing constraints and were **not** treated as wage gates.
- Owner hours and fatigue are operational workload signals, not a personal-life
  simulation. F3 is about that operational signal and repeat allowances, not
  about simulating the owner's private life.
- `lat.md` statements are intent (committed-artifact); each was verified against
  source before being relied on.

---

## High

### F1 - Conditional guard lets custom work bypass the 12-hour conflict check

- **Evidence (source-verified):** `src/farmbench/tools/registry/finance.ts`,
  `record_ancillary_income` invoke. `ownerHours` defaults to
  `units + offFarmHours` (`finance.ts:2901`), but the guard is
  `(input['ownerHours'] !== undefined || offFarmHours > 0) &&
  ownerHourConflict(ownerHours, ownerHoursAvailable)` (`:2902-2905`). The
  comparator is `src/farmbench/engine/ancillary-income.ts#ownerHourConflict`
  (`:83-90`, strict `offFarmHours > ownerHoursAvailable`); the allowance is
  `OWNER_ANCILLARY_HOURS_AVAILABLE = 12` (`finance.ts:176`).
  `post_custom_offer` accepts any positive safe-integer `units`
  (`finance.ts:2715-2722`), so a custom-work call with `offFarmHours === 0` and
  no `ownerHours` skips the check no matter how large `units` is.
- **Impact:** a request beyond the published 12-hour allowance settles and
  posts income instead of being rejected with `CAPACITY_EXCEEDED`. This directly
  violates "a request beyond the published owner-hour allowance must be
  rejected without posting income."
- **Exact fix:** in `src/farmbench/tools/registry/finance.ts`, inside
  `record_ancillary_income`, replace the conditional at `:2902-2905` with an
  unconditional call on the resolved value:
  `if (ownerHourConflict(ownerHours, ownerHoursAvailable)) { return { state, code: 'CAPACITY_EXCEEDED', data: { ownerHours, ownerHoursAvailable } }; }`
  Keep the check before the work-evidence/once-key/ledger block (`:2906+`).
- **Positive regression scenario:** `post_custom_offer` with `units: 20`, then a
  completed harvest order bound to a machine, then `record_ancillary_income`
  with that `offerId` and **no** `ownerHours`/`offFarmHours` -> must return
  `CAPACITY_EXCEEDED`, leave state unchanged, and post no ledger entry.
- **Negative regression scenario:** same offer with `units: 3` and no
  `ownerHours` -> `OK`, posting the capped amount; a wage-only call with
  `offFarmHours: 13` -> `CAPACITY_EXCEEDED`; a call at exactly `ownerHours: 12`
  -> accepted (strict `>`).

## Medium

### F2 - Custom-work hours are caller-supplied; allowance is duplicated across authorities

- **Evidence (source-verified):** `finance.ts:2901` sets
  `ownerHours = numberArg(input, 'ownerHours', units + offFarmHours)`, so when
  the caller supplies `ownerHours` the resolved value is caller-controlled. In
  contrast, `src/farmbench/engine/custom-job-market.ts#customJobOwnerHours`
  (`:205-211`) computes `round(units * hoursPerUnit + offFarmHours)`
  unconditionally, and `#acceptCustomJob` uses it against
  `CUSTOM_JOB_OWNER_HOURS_AVAILABLE` (`:31`, `:375-387`). The 12-hour value is
  repeated as `OWNER_ANCILLARY_HOURS_AVAILABLE` (`finance.ts:176`),
  `CUSTOM_JOB_OWNER_HOURS_AVAILABLE` (`custom-job-market.ts:31`), and
  `OWNER_OPERATOR_BANDS.maxHoursPerDay` (`src/farmbench/engine/labor.ts:522-525`,
  catalog `catalog/data/labour/labour.json:25` value 12), read by
  `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState` (`:549-567`).
  All three are currently 12, but they are separate literals.
- **Impact:** a caller can declare a small `ownerHours` for a large published
  job and pass the check; a catalog change desynchronizes the ancillary bound
  from the published owner band. The two custom-work entry points disagree,
  contradicting the documented "omitting `hours` cannot skip the check" parity.
- **Exact fix:** in `finance.ts` `record_ancillary_income`, for custom work
  derive hours from the published offer, e.g. reuse
  `custom-job-market.ts#customJobOwnerHours` with `CUSTOM_JOB_HOURS_PER_UNIT`
  (`:34-40`), and use `offFarmHours` for wage-only. Import the allowance from a
  single published authority rather than the `finance.ts:176` literal (ideally
  the catalog-derived `OWNER_OPERATOR_BANDS.maxHoursPerDay` exposed through
  `#ownerHoursForState`), then keep one unconditional `ownerHourConflict` call.
- **Positive regression scenario:** a posted 20-unit offer with
  `ownerHours: 1` supplied -> must still return `CAPACITY_EXCEEDED` because the
  derived hours (20) exceed 12.
- **Negative regression scenario:** a 3-unit offer with derived hours 3 ->
  `OK`; a wage-only call with `offFarmHours: 8` uses 8 hours and is accepted.

### F3 - Ancillary hours are never charged to the owner workload signal

- **Evidence (source-verified):** the handler's state mutation
  (`finance.ts:3158-3201`) writes `finance.cashCents`, notices,
  `programsState.funds`, and `extendedSystems.ancillary` only. There is no
  `wellbeing.workedHoursToday` / `advanceOwnerWellbeing` write in
  `src/farmbench/tools/registry/finance.ts` (grep: no matches). The observable
  `get_owner_status` derives `hoursWorked` from
  `wellbeing.workedHoursToday` (`src/farmbench/engine/wellbeing-system.ts:418`,
  tool at `observe.ts:1699-1711`), and `ownerHoursForState` reads the same seam
  (`scheduler/capacity.ts:556-559`).
- **Impact:** off-farm/custom work contributes no owner hours and no fatigue, so
  the operational workload signal understates the owner's commitment and each
  call effectively gets a fresh 12-hour allowance (the handler does not subtract
  already-worked hours). This makes the owner-hours constraint one-sided: the
  farm chore path charges hours (`dailyLaborCycle` /
  `advanceOwnerWellbeingTick`, `labor-system.ts:381-423`, `:626`) while the
  ancillary path does not.
- **Exact fix:** in `record_ancillary_income`, after a successful posting
  (`:3213-3233`), advance `extendedSystems.wellbeing.workedHoursToday` by the
  accepted hours through `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing`
  - operational hours only (no lifecycle/personal-life fields). Gate the
  charge on the once-key / `ALREADY_SETTLED` result so a replay cannot add hours
  twice. If the daily allowance should be cumulative, resolve it as
  `max(0, OWNER_OPERATOR_BANDS.maxHoursPerDay - ownerHoursForState(state).ownerHoursUsed)`
  in the same handler.
- **Positive regression scenario:** after a 10-hour wage-only settlement,
  `get_owner_status` reports `hoursWorked` (and the observation `owner`
  `ownerHoursUsed`) increased by 10, and a subsequent 4-hour ancillary call is
  rejected for exceeding the remaining allowance.
- **Negative regression scenario:** a `CAPACITY_EXCEEDED` rejection or an
  `ALREADY_SETTLED` replay leaves `workedHoursToday` unchanged, so hours are
  never charged without a posting.

## Low

### F4 - Discovery surface omits the ancillary allowance and caps

- **Evidence (source-verified):** `get_owner_status` returns only
  `ownerStatusPayload` fields (`observe.ts:1699-1711`,
  `wellbeing-system.ts:389-450`): `score`, `band`, `slipRate`,
  `restDayRecommended`, `hoursWorked`, `fatigue`, `stress`, `sleepDebt`. The
  separate `owner` observation slice adds `ownerHoursUsed`/`Budget`/`Cap`
  (`observe.ts:4650-4663`) from `ownerHoursForState`, but neither surface
  publishes the ancillary 12-hour allowance (`finance.ts:176`) or the phase and
  season caps (`ancillary-income.ts:17-22`, `:29`).
- **Impact:** the discovery requirement itself (workload + hours, tool
  provider-visible) is satisfied, but an agent cannot preflight an ancillary
  call against the bound that actually gates it.
- **Exact fix:** extend `get_owner_status` / `ownerStatusPayload` with
  `ancillaryOwnerHoursAvailable`, `ancillaryPhaseCapCents` (from
  `phaseAncillaryCapCents`) and remaining season headroom (from
  `seasonAncillaryRemainingCents`), sourced from the single authority in F2.
- **Positive regression scenario:** `get_owner_status` data includes the
  ancillary allowance and remaining phase/season headroom before any call.
- **Negative regression scenario:** the current response omits them but still
  includes `hoursWorked`/`fatigue` (hence WORKS, not a higher severity).

### F5 - Unreachable night phase-cap row

- **Evidence (source-verified):** `PHASE_CAP_CENTS.night = 3000`
  (`ancillary-income.ts:21`) but `record_ancillary_income` declares
  `phase: 'M/A/E'` (`finance.ts:2761`) and maps `night` to `evening`
  (`:2995-2997`).
- **Impact:** dead configuration; the callable surface uses only
  6000/9000/4500 caps.
- **Exact fix:** remove the `night` row from `PHASE_CAP_CENTS` and narrow
  `AncillaryPhase` (`ancillary-income.ts:9`), or document the `night -> evening`
  mapping as intentional in `lat.md/enterprise-economics.md#Ancillary income`.
- **Positive regression scenario:** a night invocation is `PHASE_NOT_ALLOWED`
  at the dispatcher (static expectation; runtime not re-probed).
- **Negative regression scenario:** an evening call uses the 4500-cent cap.

### F6 - Zero-headroom call is an `OK` no-op with no posting

- **Evidence (source-verified):** `finance.ts:3056-3077` returns `code: 'OK'`
  with `recordedCents: 0` when `recordedCents === 0`, `costCents === 0` and
  `liabilityCents === 0`, with no `postLedgerEntry`. `dominanceBlocked` and
  headroom are still in `data` (`:3066-3073`).
- **Impact:** the documented "capped job still posts real cash" guarantee holds
  only while headroom remains; at zero headroom the call is indistinguishable
  from a settled call by `code` alone, though `data` discloses it.
- **Exact fix:** return a distinct informational code (e.g. `CAP_REACHED`) from
  the `:3056-3077` branch while keeping `dominanceBlocked`/headroom in `data`;
  optionally assert `ancillary.incomeCents <= SEASON_ANCILLARY_CAP_CENTS` at the
  observation/invariant boundary.
- **Positive regression scenario:** at zero phase/season headroom the call
  returns the informational code with `recordedCents: 0` and posts nothing.
- **Negative regression scenario:** with partial headroom the call posts
  `recordedCents > 0` and returns `OK` with a lower `remainingSeasonCapCents`.

---

## Verified working (not findings)

- `ownerHourConflict` itself is a strict, validated `> allowance` comparison
  (`ancillary-income.ts:83-90`); exactly 12 hours is accepted.
- Wage-only work needs no offer and is priced once by
  `offFarmWageCents` (`:93-100`) folded into `ancillaryIncomeCents` (`:50-64`).
- `completedHarvestWorkEvidence` (`finance.ts:196-224`) requires a completed,
  machine-bound harvest order and returns `NO_WORK_EVIDENCE` otherwise.
- `accept_custom_job` applies the hour bound unconditionally via
  `customJobOwnerHours` (`custom-job-market.ts:205-211`, `:375-387`).
- Once-key settlement (`finance.ts:2944-2987`, `ledger.ts:150-175`, `:270-275`)
  prevents double-posting of a completed work order.
- Phase/season caps truncate `recordedCents` and all headroom fields are
  returned to the caller (`finance.ts:3020-3024`, `:3213-3233`); a cap returns
  `OK` rather than a rejection.
- Wage-only income posting to `custom_work` (`:3132-3140`) is a design note, not
  a finding: no separate `wages` account exists and the sibling custom-job path
  uses the same account.

## Resolved since prior audit

**None.** The prior report in this folder (dated 2026-12-16) was treated only as
a historical lead. Re-reading current source shows every prior finding is still
present; line numbers shifted but logic is unchanged:

| Prior finding | Current source check | Status |
|---|---|---|
| F1 ownerHours bypass | `finance.ts:2901-2905` (was 2889-2891) | Still present |
| F2 two hour authorities | `finance.ts:176`, `custom-job-market.ts:31`, `labor.ts:522-525` | Still present (all equal 12 today) |
| F3 hours not charged | no `wellbeing` write in `finance.ts` | Still present |
| F4 wage income to `custom_work` | `finance.ts:3132-3140` | Still present (design note) |
| F5 dead night cap | `finance.ts:2761`, `:2995-2997` | Still present |
| F6 zero-headroom `OK` no-op | `finance.ts:3056-3077` | Still present |
| Stage-1 fix (ancillary caps in `get_owner_status`) | `observe.ts:1699-1711`, `wellbeing-system.ts:389-450` | Not implemented |

Consequently this re-run does not upgrade the verdict; the same high-severity
bypass (F1) remains the top fix.
