# Stages 11, 12, 13 and 14 — Failure modes; economics/invariants; deadline observability & negotiation recovery; year-boundary continuity

## Verdict
- Stage 11 (failure modes): **Partially functional** (the "missing named ID" failure does not exist).
- Stage 12 (economics/invariants/repeatability): **Not verifiable** (source-only; no run).
- Stage 13 (deadline observability/recovery): **Partially functional**.
- Stage 14 (year-boundary continuity): **Partially functional**.

## Evidence matrix
| Stage | Failure / concern | Guard path | Recovery | Exact symbol | Evidence |
|---|---|---|---|---|---|
| 11 | Missing named landlord ID | **not a real failure** — `landlord-hansen` exists | n/a | `lease-shared.ts:11`; `landlords.json:5` | source-verified |
| 11 | Missed renewal deadline | `missedNoticeRecurrenceDay` | next term notice | `lease-shared.ts:25` | source-verified |
| 11 | Failed negotiation at expiry | `expiry_days: 14` | reopen | `profiles.json:43`; `negotiation.ts` | source-verified (profile) |
| 11 | Conservation breach clawback | lease terms + ledger | pay clawback | `lease-engine.ts` | not re-verified |
| 11 | Unpayable rent call | settlement reservation release notices | renegotiate/borrow | `lease-engine.ts:1223-1233` | source-verified |
| 13 | 14-day expiry published | negotiation expiry in absolute days | reopen | `lease-engine.ts:1059-1061` | source-verified |
| 13 | Bounded outcome | 35% relationship weight, 8% reservation spread | accept/counter/refuse | `profiles.json:41-42` | source-verified |
| 14 | Lease continuity | `LeaseAgreement` persisted; standing persisted | next-season negotiation reads score | `reputation.ts:173`; `lease-engine.ts` | source-verified (symbol) |
| 12 | Settlement | `postLedgerEntry` | — | `ledger.ts#postLedgerEntry` | source-verified (symbol) |
| 12 | Scoring/invariants | `scoreFarmRun`, `assertStateInvariants` | — | `scoring.ts`, `state/invariants.ts` | not re-verified |

## Trace
The rent obligation fails safely: a crop-share/flex settlement with no matching agreement, no deliverable lot, no quote or a failed sale releases its reservation and emits an explicit notice rather than double-paying or vanishing (`lease-engine.ts:1164-1361`). The 14-day offer expiry is computed in absolute days so it survives year boundaries (`lease-engine.ts:1059-1061`). The negotiation outcome is bounded by the 35% relationship weight and 8% reservation spread.

## Limits
- No fixed-seed 365-day run was executed; economic viability, invariant survival across the year
  boundary and a second lease cycle are not established from source alone. Not re-probed.
- Whether `assertStateInvariants` explicitly rejects a second lease on the same field or a vanished
  unpaid rent obligation was not verified.
- Conservation clawback posting was not traced.
