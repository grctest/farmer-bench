# Source-verified findings - owner hours and ancillary income

Each finding has the exact source symbol, the live-caller chain, and a positive
(trigger) and negative (control) regression scenario. All are
`source-verified`; no runtime output was collected.

Counts: **3 high, 2 medium, 1 low**.

---

## F1 - HIGH - The owner-hour bound is skipped on `record_ancillary_income` custom work

**Exact symbols**

- `src/farmbench/tools/registry/finance.ts#record_ancillary_income` handler,
  `src/farmbench/tools/registry/finance.ts:2774-2782`:
  ```ts
  const ownerHoursAvailable = OWNER_ANCILLARY_HOURS_AVAILABLE;
  const ownerHours = numberArg(input, 'ownerHours', units + offFarmHours);
  if (
    (input['ownerHours'] !== undefined || offFarmHours > 0) &&
    ownerHourConflict(ownerHours, ownerHoursAvailable)
  ) { ... CAPACITY_EXCEEDED ... }
  ```
- `src/farmbench/engine/ancillary-income.ts#ownerHourConflict` (`:87-94`).
- `src/farmbench/engine/custom-job-market.ts:380-389`
  (`acceptCustomJob`) does the same check **unconditionally** via
  `customJobOwnerHours` (`:209-215`).

**Chain**

`get_observation`/tool envelope advertises `record_ancillary_income`
(`finance.ts:2633`) -> handler reads a listed `custom_offer:` entry
(`:2664-2725`) -> harvest evidence gate (`:2761`) -> hour check (`:2774`). On the
custom branch `offFarmHours` is normally 0 and `ownerHours` is normally omitted,
so the guard's condition is false and the settlement proceeds with
`ownerHours` defaulting to `units` (never compared).

**Positive scenario (bug triggers)**

Listed offer with `units: 20` (or any units > 12), call
`record_ancillary_income { offerId, workOrderId: <completed machine harvest> }`
with no `ownerHours` and no `offFarmHours`.
Expected: `CAPACITY_EXCEEDED` (20 > 12, the same result `accept_custom_job`
gives). Actual (source-derived): `OK`, income settled.

**Negative scenario (control)**

Same call with `units: 5` (or with `ownerHours: 20` explicitly supplied) ->
`OK` for 5 units; `CAPACITY_EXCEEDED` when 20 is supplied explicitly. This
proves the guard works when its condition is met and isolates the skip to the
omitted-hours case.

**Fix**

Compute `ownerHours` from the settled units unconditionally
(`const ownerHours = numberArg(input,'ownerHours', units + offFarmHours)` and
always call `ownerHourConflict`), matching
`src/farmbench/engine/custom-job-market.ts:380-389`. Share one helper between
both paths.

---

## F2 - HIGH - The per-phase ancillary cap is not cumulative on the `accept_custom_job` path

**Exact symbols**

- `src/farmbench/engine/custom-job-market.ts#acceptCustomJob`: `:405-412`
  applies `cappedAncillaryIncomeCents(grossCents, phase)` per call and pays
  `revenueCents`; it never reads or writes
  `extendedSystems.ancillary.recordedThisPhaseCents`.
- Only `record_ancillary_income` tracks phase usage
  (`src/farmbench/tools/registry/finance.ts:2891-2910`, `:3070-3077`).
- `src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents`
  (`:71-79`) is stateless: it caps one call, not a phase total.

**Positive scenario**

In one phase, accept two offers each with gross >= the phase cap
(`phaseAncillaryCapCents`, `ancillary-income.ts:21-26`).
Expected: first pays the cap, second pays 0 (remaining cap).
Actual (source-derived): each pays up to the full phase cap.

**Negative scenario**

One accept in a fresh phase -> pays up to the cap; a second accept after the cap
is exhausted via `record_ancillary_income` (which does track usage) -> the record
path pays 0. This shows the seam exists but only one path honours it.

**Fix**

Have `acceptCustomJob` read and update the same
`extendedSystems.ancillary` phase record (or a shared `settleAncillary` helper)
so `recordedThisPhaseCents` is one authority.

---

## F3 - HIGH - Two independent season-cap ledgers for one published season ceiling

**Exact symbols**

- `record_ancillary_income` reads `extendedSystems.ancillary.incomeCents`
  (`finance.ts:2897-2903`) and writes it back (`:3070-3076`), then applies
  `seasonAncillaryRemainingCents` (`:2891`, `:2944-2950`).
- `acceptCustomJob` sums its own `customJobMarket.settled` revenue rows
  (`custom-job-market.ts:390-401`) and applies the same
  `seasonAncillaryRemainingCents` (`:405-412`).
- Both use `SEASON_ANCILLARY_CAP_CENTS` (`ancillary-income.ts:33`); the seams are
  distinct (`extendedSystems.ancillary` in `state/types.ts:229-236` vs
  `extendedSystems.customJobMarket` declared at `custom-job-market.ts:77-81`).

**Positive scenario**

Drive `accept_custom_job` until its season total reaches
`SEASON_ANCILLARY_CAP_CENTS`, then settle wage-only income through
`record_ancillary_income` with a large `offFarmHours`.
Expected: remaining season room is 0 -> recorded 0.
Actual (source-derived): the record path sees a separate ledger starting at 0
and pays up to the full season cap again.

**Negative scenario**

Max the season through `record_ancillary_income` only -> a later call on the same
path is truncated to 0 (the `extendedSystems.ancillary` branch is cumulative).
This isolates the defect to the cross-path split.

**Fix**

One season ledger: make both paths read/write the same persisted field (e.g.
`extendedSystems.ancillary.incomeCents`), or have `acceptCustomJob` consult the
shared seam in addition to its own rows.

---

## F4 - MEDIUM - Ancillary work never consumes owner hours or raises fatigue

**Exact symbols**

- `ownerHourConflict` is checked against a constant
  (`finance.ts:167`, `:2775`; `custom-job-market.ts:35`, `:381`), never against
  remaining hours `ownerHoursForState` (`scheduler/capacity.ts:567-591`).
- Neither settlement path writes `wellbeing.workedHoursToday` (grep: no
  `wellbeing`/`addOwnerHours` in `finance.ts` or `custom-job-market.ts`).
- The intended mechanism exists: `info-common.ts:35-53#addOwnerHours` is used by
  advice/events purchases (`info-economy.ts:383`, `:532`, `:727`, `:1001`;
  `info-events.ts:77`), and the labor system increments the same seam for work
  orders (`labor-system.ts:395-412`).

**Positive scenario**

Work 12 hours of off-farm/custom work, then bind the owner to a field order in
the same day.
Expected: owner has little/no capacity left (hours already used).
Actual (source-derived): `ownerHoursUsed` is unchanged, so dispatch and slip
risk behave as if no off-farm work happened.

**Negative scenario**

Buy a paid advice visit (which calls `addOwnerHours`): `get_owner_status`
`hoursWorked` rises and the owner's dispatch capacity is reduced. This proves
the seam is functional and that ancillary is the exception.

**Fix**

In both settlement paths, after a successful settlement call
`addOwnerHours(state, ownerHours)` (or debit a shared owner-hours seam), and
check `ownerHourConflict(ownerHours, maxHoursPerDay - ownerHoursUsed)` instead
of the constant. Keep the 12-hour allowance as an additional daily bound if it
is intentional.

---

## F5 - MEDIUM - The 12-hour allowance is duplicated and not exposed to the agent

**Exact symbols**

- `OWNER_ANCILLARY_HOURS_AVAILABLE = 12` (`finance.ts:167`).
- `CUSTOM_JOB_OWNER_HOURS_AVAILABLE = 12` (`custom-job-market.ts:35`).
- `get_owner_status` (`tools/registry/observe.ts:1695-1710`) returns
  `ownerStatusPayload` (`wellbeing-system.ts:389-426`), whose `OwnerStatus`
  (`:326-332`) carries `hoursWorked` but not the ancillary allowance; the
  observation owner block (`observe.ts:3946-3955`) adds
  `ownerHoursUsed/ownerHoursBudget` from `ownerHoursForState`, not the ancillary
  allowance.

**Positive scenario**

Change one constant (e.g. finance to 13) -> the two settlement paths disagree on
what is oversized. A test that asserts both come from one exported authority
fails today only if the constants differ; the drift is latent.

**Negative scenario**

Both are currently 12, so a call with 12 hours passes and 13 is refused on both
paths - the current agreement. The defect is the duplication and the missing
readout, not today's value.

**Fix**

Move one exported constant (e.g. `OWNER_ANCILLARY_HOURS_AVAILABLE`) into
`engine/ancillary-income.ts`, import it in both paths, and add it to
`get_owner_status` (`ancillaryHoursAvailable`, `ancillaryHoursUsedToday`).

---

## F6 - LOW - Wage-only settlements have no idempotency marker

**Exact symbols**

- `finance.ts:2831-2846`: `postingOnceKey` is the late-settlement key or the
  custom completion key; for wage-only both are undefined, so the ledger entry
  has no once-key.
- Dispatcher dedupe is per round: the idempotency key embeds `roundsUsed`
  (`src/farmbench/runner/dispatcher.ts:901-919`), so a repeat in a later round is
  a new key.
- Custom work, by contrast, is marked per evidence id and day
  (`finance.ts:2794-2830`).

**Positive scenario**

Call `record_ancillary_income { offFarmHours: 6, wageCentsPerHour: 1000 }` twice
in the same phase, in two different rounds, with different `callId`s.
Expected: second call is refused or truncated as already settled.
Actual (source-derived): second call posts another 6,000 cents (bounded only by
the phase cap).

**Negative scenario**

Repeat a custom-work settlement for the same machine-harvest evidence on a later
day -> `ALREADY_SETTLED`; the same-day repeat is bounded by the cap as documented
(`finance.ts:2794-2830`).

**Fix**

Derive a once-key for wage-only settlement from the session/day/phase and the
normalized `{offFarmHours, wageCentsPerHour}` (or require a `callId`), and pass
it to `postLedgerEntry`.

---

## What works (no finding)

- `ancillaryIncomeCents`, `offFarmWageCents` and `cappedAncillaryIncomeCents`
  are pure, validated and used by the handler
  (`ancillary-income.ts:54-79`; `finance.ts:2863`, `:2867-2871`).
- Phase and season caps truncate gross income and the truncated amount is
  returned (`finance.ts:2891-2950`, `:3100-3112`).
- A capped or loss-making job still posts the real cash movement and returns
  `OK` (`finance.ts:2944-3050`).
- Custom work requires completed, machine-bound harvest evidence
  (`finance.ts:188-215`, `:2761-2773`).
- `get_owner_status` exposes workload (`hoursWorked`, fatigue, stress, sleep
  debt, band, slip rate) (`observe.ts:1695-1710`;
  `wellbeing-system.ts:326-349`).
