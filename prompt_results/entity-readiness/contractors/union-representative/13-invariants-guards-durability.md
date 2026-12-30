# 13 — Invariants, guard paths and 365-day durability

## Scope

Verify `assertStateInvariants` holds after the fee posts, after `runTick` and
across the year boundary; that too-early, too-late, insufficient-cash and
duplicate paths fail safely; and that a fixed-seed 365-day run using the rep
reaches terminal state without harness faults or money minting.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Consultation invariant wired | `invariants.ts:203` `{ domain: 'consultation', check: assertConsultationState }` | source-verified | `src/farmbench/engine/state/invariants.ts:203` |
| Cap check | total retained ≤ 24; per-year-per-specialist ≤ 6 | source-verified | `invariants-extra.ts:1785-1796`, `:1880-1886` |
| Unique ids | checked | source-verified | `invariants-extra.ts:1792-1796` |
| Fee matches catalog | for `union_rep` (not standing-priced) `costCents === 5000` required | source-verified | `invariants-extra.ts:1801-1808` |
| Brief/quality/conflict/topic checks | `briefQuality ∈ [0.5,1]`, `conflictOfInterest === false`, topic in `CONSULT_TOPICS` | source-verified | `invariants-extra.ts:1808-1825` |
| Day bounds | `requestedDay`/`arrivalDay` ∈ 1..365; `expires` ordering | source-verified | `invariants-extra.ts:1826-1863` |
| After `runTick` | full `assertStateInvariants` at night/validation | source-verified | `src/farmbench/engine/tick.ts:117-124`; `facade.ts:341-346` |
| After booking | handler calls `assertStateInvariants` in tests; production tick validates | source-verified | committed-artifact `tests/unit/entity-readiness/contractors-union-representative.test.ts:121` |
| Year boundary | clock rolls year; consultation records retained; no rewrite | source-verified | `clock.ts:139-144`; `consultation.ts:1430-1474` |
| Too early (advance before arrival) | `advanceConsultationNight` leaves record unresolved | source-verified | `consultation.ts:644` |
| Too late (day 365 booking) | `VALIDATION_ERROR` before debit | source-verified | `consultation.ts:509-525` |
| Insufficient cash | `INSUFFICIENT_FUNDS` before posting | source-verified | `consultation.ts:508-510` |
| Duplicate | `DUPLICATE_CONSULT` before posting | source-verified | `consultation.ts:443-475` |
| Money minting | fee removes cash; refund restores exactly; forfeiture moves classification only | source-verified | `consultation.ts:557-578`, `:1710-1765` |
| Harness fault path | same-tick post after `close_period` throws | **defect** | `ledger.ts:161-168` (URN-06) |
| Fixed-seed 365-day run | **not performed** | — | — |

## Guard-path analysis (source-derived)

- **Too early:** a request resolves only when `now >= arrival`; calling
  `advanceConsultationNight` before arrival is a no-op (record stays pending).
- **Too late:** a day-365 request computes `arrival.yearIndex = 1` and is
  rejected before the ledger post. The state returned is the input state.
- **Insufficient cash:** rejected before the ledger post.
- **Duplicate key/brief:** rejected before the ledger post.
- **Boundary:** a day-364 request (`arrival = 365`) is accepted and resolves
  at the night of day 365, then rolls into year 1; the record remains retained
  and its `expires` can land in year 1. `assertConsultationState` accepts the
  record because `arrivalYearIndex <= expiresYearIndex`.
- **Retention eviction (hidden clearance):** when the retained list is at 24,
  `pruneResolvedForRetention` may retire the stale union record (priority 0).
  That silently removes the `unionRepLabourBlock`, re-enabling payroll without a
  fresh consult. This requires 24 live/pending records, so it is not
  economically attractive, but it is a hidden path.
- **No double-charge:** an already-resolved record is skipped by
  `advanceConsultationNight`; a cancelled record is removed.
- **No auto-refund at expiry:** expiry yields `ADVICE_EXPIRED` only; fee stays
  spent.

## Verdict

**Partially functional** (source-verified; not runtime-probed). The guard paths
and invariants are sound, and the consultation seam is capped and bounded.
Remaining: no 365-day run was executed to confirm terminal state; a same-tick
close throws; retention eviction can clear the block.

## Findings

- URN-05 (Low): horizon/duplicate rejection detail dropped.
- URN-06 (Low): same-tick post after `close_period` throws.
- URN-07 (Low): legacy-record freshness inconsistency.
- Observation: 24-record retention eviction can clear a stale union block
  (documented here, not separately ranked).
