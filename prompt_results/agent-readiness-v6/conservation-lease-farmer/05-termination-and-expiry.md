# Stage 5 — Termination and expiry

**Stage verdict:** **Fully functional** (source-verified). Early exit claws back 20% once, frees the field, records a cycle that blocks same-year re-enrollment, and accrues any unpaid clawback to `accounts_payable` rather than silently forgiving or rejecting it. Annual expiry is swept on the year boundary with a live caller. No open finding beyond the resolved historical Critical.

## Evidence matrix

| Claim | Source symbol / location | Evidence class |
|---|---|---|
| One registry entry, `terminate_land_enterprise`, `operations`, `M/A/E`, order 159, aliases `enrollmentId`/`enrollment_id` | `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries`; `input-schema-fallbacks.json#tools.terminate_land_enterprise` | source-verified |
| Unknown/expired enrollment rejection | `terminateLandEnterprise`: `UNKNOWN_ID`, `PRECONDITION_FAILED` when `expiresYearIndex < clock.yearIndex` | source-verified |
| Early-exit clawback = 20% of annual payment | `EARLY_EXIT_CLAWBACK_SHARE = 0.2`; `clawbackCents = round(annualPaymentCents * share)` | source-verified |
| No insufficient-funds rejection — shortfall accrues | `paidCents = min(max(0,cash), clawback)`; `unpaidCents` posted as `accounts_payable`; documented in the helper's Purpose comment | source-verified, intentional design |
| Field release | termination deletes `enterpriseUse` and `enrolledAcres` for restricting kinds | source-verified |
| Cycle recorded, blocking same-year re-enroll | `LandEnterpriseCycle` appended with `yearIndex: enrollment.enrolledYearIndex`; `enrollLandEnterprise` checks `cycles.some(c=>c.fieldId===fieldId && c.yearIndex===clock.yearIndex)` | source-verified (resolves historical Critical) |
| Idempotency of termination | second call finds no enrollment → `UNKNOWN_ID`; no ledger replay | source-verified |
| Scheduled-item cleanup | none exists for land enterprises; no scheduled item is created at enrollment | source-verified |
| Annual expiry / year-boundary sweep | `sweepExpiredLandEnterprises` drops entries with `expiresYearIndex < clock.yearIndex` and frees fields unless another active restricting enrollment holds them; called from `enrollLandEnterprise` and `advanceLandEnterpriseNight` | source-verified |
| Clawback preview on termination result | tool response merges `landEnterpriseStatusView(result.state).clawbackPreviews` | source-verified |
| Invariant support for cycles | `assertLandEnterpriseState` validates `clawedBackCents <= paidCents`, unique `fieldId:yearIndex`, year not in future | source-verified |
| Historical Critical "mint by enroll/terminate/re-enroll" | current source has cycle guard and invariant | historical → resolved |

## Complete trace

- **Public tool / action and exact schema:** `terminate_land_enterprise`, `domain:'operations'`, `phase:'M/A/E'`, `order:159`, args `enrollmentId`/`enrollment_id` (plus generated common keys); no explicit `inputSchema`.
- **Registration and availability predicate:** single entry in `landEnterpriseToolEntries`; no enabling prerequisite; dispatcher accepts in M/A/E and rejects in Night (non-interactive).
- **Handler:** tool entry → `terminateLandEnterprise(state, id, state.clock)`; `OK` returns `{enrollment, amountCents: -clawbackCents, clawbackPreviews}`.
- **Engine mutation:** `postLedgerEntry` (only when `clawbackCents > 0`) debits `profile.accountId` by the full clawback and credits `cash` and/or `accounts_payable`; `finance.cashCents` recomputed from ledger; field seams deleted; enrollment removed and cycle appended; no notice posted on clean exit.
- **Scheduler / Night caller:** none for termination itself (synchronous). Expiry happens on the next enroll or Night sweep via `events.ts#createEventSystem` → `advanceLandEnterpriseNight` → `sweepExpiredLandEnterprises`.
- **Persisted state and invariants:** `extendedSystems.landEnterprises.enrollments`, `.cycles`; ledger journal and `finance.cashCents`; field seams. `assertLandEnterpriseState` enforces cycle validity and uniqueness; `assertLedgerBalanced` guards the posting.
- **Observation / alert:** termination result includes updated clawback previews; subsequent status/alerts no longer show the ended enrollment (its duty alert disappears).
- **Ledger / NAV settlement:** balanced single posting; the clawback debits the enterprise income account and returns cash/payable; no receivable created; the cycle records `paidCents`/`clawedBackCents` for audit.
- **Exact source symbols:** `terminateLandEnterprise`, `LandEnterpriseCycle`, `withLandEnterpriseCycles`, `sweepExpiredLandEnterprises`, `EARLY_EXIT_CLAWBACK_SHARE`, `ledger.ts#postLedgerEntry`, `invariants-extra.ts#assertLandEnterpriseState`.

## Checks

- **Early-exit clawback:** pass — exactly 20%, once.
- **Insufficient-funds rejection:** deliberately absent; the remainder is a payable (documented, and consistent with `finance#Obligations, tax, and bankruptcy` uncovered-obligation handling). Not a defect.
- **Field release:** pass for full-commitment easements; hunting leases had no field flag to release.
- **Scheduled-item cleanup:** not applicable.
- **Year-boundary re-enrollment:** pass — the cycle is keyed to `enrolledYearIndex`, so the same field can enroll again in a later year; within a year, a second cycle is refused.
- **Rejection rollback:** pass — unknown/expired ids return untouched state.
- No runtime probe was performed.
