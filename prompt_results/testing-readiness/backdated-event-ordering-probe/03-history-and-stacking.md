# History identity and insurance stacking

## Scope

A late filing must not rewrite earlier snapshots, notices or ledger lines, and the same loss must not also collect a full insurance indemnity through the event seam.

## Design intent

- `lat.md/provenance-integrity.md#Canonical hashing` — `canonicalHash` hashes canonical bytes with a domain version; state updates never mutate a cached object in place, so an earlier state digest stays stable.
- `lat.md/finance-night.md#Insurance and payroll` — `insuranceSettlementNight` runs only on day 365 and "audits insured versus actually planted acres".
- `lat.md/information-programs.md#Programs` — a shared per-event recovery ceiling across aid and indemnity.

## Source path

- `src/farmbench/core/canonical.ts#canonicalHash` (line 68) and `src/farmbench/engine/facade.ts#stateHash`.
- `src/farmbench/engine/finance/insurance-night.ts#disasterRecoveryRoomCents` (line 140) computes `remaining = cap(acres) - disasterRecoveryPaidCents(...)` and the settlement clamps `payableIndemnity = min(indemnity, room)`; a zero room posts `INSURANCE_CLAIM_BLOCKED`.
- `src/farmbench/engine/disaster-aid.ts#disasterRecoveryPaidCents` (line 247) aggregates the aid bucket and settled indemnities; `disasterRecoveryCapCents` (line 261) is `acres × 12000c`.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (line 256) validated the post-claim state.

## Observed (seed 1)

| Check | Before | After | Verdict |
|---|---|---|---|
| Pre-filing state hash | `6e929c3d…d60c2` | `stateHash(preFilingState)` re-read unchanged after filing and claim | byte-identical |
| Ledger postings prefix | 1 posting | 2 postings (the new aid accrual); prefix hash identical | not rewritten |
| Notices | hash N | identical after filing | not rewritten |
| Event record | `startTick 396 / expiresAtTick 424` | unchanged | not rewritten |
| State invariants | — | `assertStateInvariants(state)` → OK | valid |

Stacking probe (year-end `insuranceSettlementNight`, same 10-ac drought-derived loss, `claimLossDay 103`, zero harvest):

| Scenario | `settledCents` | Tail notice |
|---|---|---|
| Aid paid 120000c (cap 120000c) | 0 | `INSURANCE_CLAIM_BLOCKED` (shared recovery cap exhausted) |
| No aid filing | 684000 | none (normal indemnity) |

Recovery bucket after the claim: `disaster_recovery:drought:farm:0 = 120000`, equal to `disasterRecoveryCapCents(10) = 120000`; remaining room 0.

## Outcome

**Pass.** No earlier canonical row was rewritten, and the shared per-event recovery ceiling prevented the same loss from also collecting an insurance indemnity.
