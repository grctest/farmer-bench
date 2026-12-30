# Stage 5 — Lapse

**Gate:** `nonCropLapsedYear` blocks a claim in a lapsed year and the denial is
observable.

**Verdict: Partial — the in-year lapse gate and notice exist, but a
pre-re-enrolment loss still pays; the year-context arm is not exercised in a
one-year horizon** (`source-verified`).

## Evidence matrix

| Gate / trace element | Evidence |
|---|---|
| Public tools | `renew_non_crop_policy` (order 32.2, phase `M/A/E`), `claim_non_crop_loss` (order 32.3), `get_insurance_status`, `get_upcoming_obligations` |
| Exact schema | `renew_non_crop_policy`: generated closed mutation schema with `policy_id`/`policyId`, `action`/`verb`; `claim_non_crop_loss` as in Stage 4 |
| Registration / availability | all provider-visible; no availability predicate; `renew_non_crop_policy` is callable in any `M/A/E` window |
| Handler | `renew_non_crop_policy` (`src/farmbench/tools/registry/insurance.ts:1655–1693`); `claim_non_crop_loss` (`:1696–1960`) |
| Lapse derivation | `nonCropLapsedYear` (`src/farmbench/engine/non-crop-insurance.ts:215`) reads `noncrop_lapsed:<id>:<year>` markers from `programsState.applications`; `nonCropReEnrolledYear` (`:236`) reads `noncrop_reenroll:<id>:<year>:<day>` constant/string; `nonCropReEnrolledDay` (`:812`) reads the day |
| Active predicate | `policyActive` (`:183`): without year context, active while `currentDay <= renewalDay`; after that only if `currentDay >= reEnrolledDay`. With year context, a prior `lapsedYearIndex < yearIndex` requires a `reEnrolledYearIndex >= yearIndex` |
| Night caller | `settleDueNonCropPremiums` (`:839`), from `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:161`), writes `noncrop_lapsed:<id>:<yearIndex>` and a `NON_CROP_LAPSED` notice when `policyActive` is false, and skips billing |
| Claim gate | `claim_non_crop_loss` computes `active = policyActive(...)`, passes it into `claimPayoutCents`, and returns `CLAIM_DENIED` with `policyActive: false` and reason `'policy lapsed; re-enrol before claiming'` when `payout <= 0` |
| Persisted state / invariants | lapse/re-enrol markers are application strings; `assertProgramsState` (`src/farmbench/engine/state/invariants-extra.ts:2271`) rejects duplicate applications |
| Observation / alert | `NON_CROP_LAPSED` notice; `get_insurance_status` returns `active`; `get_upcoming_obligations` lists the renewal with a `pastDue` flag when inactive |
| Ledger / NAV | a lapsed claim posts nothing; no ledger entry; `finish` state unchanged |
| Exact source symbols | `src/farmbench/engine/non-crop-insurance.ts#nonCropLapsedYear`, `#nonCropReEnrolledYear`, `#nonCropReEnrolledDay`, `#policyActive`, `#settleDueNonCropPremiums`; `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss`, `#renew_non_crop_policy` |
| Evidence class | `source-verified` (no runtime probe) |

## What works

- A policy whose `renewalDay` has passed without re-enrolment is inactive.
  `settleDueNonCropPremiums` records the lapse marker and emits
  `NON_CROP_LAPSED` (`NOTICE-NONCROP-LAPSED-<id>-<year>`).
- A claim filed while the policy is inactive and for which evidence exists
  computes `payout = 0`, returns `CLAIM_DENIED`, and posts no cash or marker.
- A previously used loss cannot be claimed a second time (`ALREADY_FILED`).
- `get_insurance_status` shows `active: false` for the lapsed policy.

## Gap 1 — pre-re-enrolment loss pays after re-enrolment (NCA-03)

The claim handler checks `policyActive` on the **claim day**, not on the
**loss day**:

1. The policy has `renewalDay = 100`; it lapses on day 101 and a loss occurs
   on day 110 while it is inactive.
2. On day 115 the agent calls `renew_non_crop_policy`. The handler appends
   `noncrop_reenroll:<id>:<year>:115` and returns `OK`.
3. On the same day the agent claims with the day-110 loss. `policyActive(100,
   115, 115)` is `true`; `nonCropObservedLoss` returns `noticeMet: true`
   (day difference 5 ≤ 30). The payout is computed and paid.

The documented invariant in the module header is "a lapsed policy pays nothing
for events before re-enrolment"; the current code enforces only the current-day
state, so re-enrolment revives a pre-existing loss. The same defect applies
when `nonCropLapsedYear` is used across a year boundary: the
`reEnrolledYearIndex >= yearIndex` check says nothing about the loss day.

## Gap 2 — re-enrolment is free and not idempotent (NCA-05)

- `renew_non_crop_policy` has no cost, no premium reference, and does not
  update the policy's `renewalDay` or record a new premium due. Re-enrolement
  after a lapse restores coverage for the remainder of the year without a new
  premium.
- It appends `noncrop_reenroll:<id>:<yearIndex>:<day>` unconditionally. A
  second call on the same day creates an identical application string, and
  `assertProgramsState` rejects duplicate applications. The dispatcher then
  catches the invariant failure and returns `VALIDATION_ERROR` with
  `INVARIANT_VIOLATION` instead of an idempotent `ALREADY_FILED`/no-op.
- `renew_non_crop_policy` also succeeds on an active policy and on a policy
  that has never lapsed; the extra marker is harmless until duplicated, but it
  is not a true renewal primitive.

## Gap 3 — the cross-year `nonCropLapsedYear` arm is not exercisable in a 365-day run (NCA-09)

`state.clock.yearIndex` is 0 for the whole one-year horizon, so
`lapsedYearIndex < yearIndex` can never be true. The in-year day predicate is
the only live lapse gate in this benchmark. The year-context branch is present
and tested with hand-built year-1 fixtures (committed-artifact), but a real
fixed-seed 365-day run never reaches it. If the intended check is the
`nonCropLapsedYear` history, the benchmark horizon or a year-boundary schedule
must be considered.

## Verdict detail

- **Exposed: partial.** Renew and claim are exposed; the read/quote tool is
  blocked (NCA-02).
- **Reachable: pass** — the agent can lapse by choosing an early `renewalDay`
  and can re-enrol.
- **Executed: partial.** Lapse marker/notice works; re-enrol stops at the
  duplicate-marker invariant.
- **Effective: partial.** Same-year lapsed claims are denied; pre-re-enrolment
  losses are paid after re-enrolment.
- **Observable and recoverable: partial.** Lapse notice and active flag exist;
  the denial is only an immediate result, and the agent cannot preflight the
  notice clock because the quote tool is blocked.
- **Settled and durable: pass** for denials (no posting).
- **Repeatable and economical: fail.** A lapsed year can be revived for free
  and a pre-existing loss can still be paid.

## Required fix

See [findings-and-fixes.md](findings-and-fixes.md) — NCA-03 compares the loss
absolute day with the re-enrolment day; NCA-05 makes re-enrol idempotent and
prices the renewal; NCA-09 records the horizon limit.

