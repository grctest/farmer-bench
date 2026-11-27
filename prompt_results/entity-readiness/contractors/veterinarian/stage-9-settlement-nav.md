# Stage 9 — Settlement and ledger/NAV

**Stage verdict: Fully functional** — every fee posts once as a balanced double-entry transaction, cash is re-derived from the freshly posted ledger, and no second charge occurs when the reply arrives.

## Public tool / action and exact schema

All money-moving vet actions: `manage_consultation action=request`, `manage_livestock` procedure actions, `euthanize_livestock`, `husbandry_task vet`, preventive/reproductive tools. No caller price argument reaches any of these handlers (fees are catalog/constant derived).

## Registration / availability predicate

Covered in stages 1/6/8. Both `professional_fees` and `veterinary` are valid accounts in `CHART_OF_ACCOUNTS` (`engine/ledger.ts:112`, `:107`), so `postLedgerEntry` cannot throw on an unknown account.

## Handler / engine mutation

| Product | Fee | Debit account | Source |
|---|---:|---|---|
| Vet consult | 25,000¢ | `professional_fees` | `engine/consultation.ts:246-262` |
| `call_vet` | 8,000¢ flat | `veterinary` | `tools/livestock/registry-livestock-husbandry.ts:852-868` |
| `pregnancy_check` | 1,500¢ | `veterinary` | `...:608`, `634-642` |
| `assist_birth` (vet method) | 12,000¢ | `veterinary` | `...:723-728`, `763-771` |
| Euthanasia | 15,000¢ + 2,500¢/head | `veterinary` | `tools/registry/animal-care.ts:1001-1016` |
| `husbandry_task vet` | 15,000¢ | `veterinary` | `engine/care.ts:104-110,138` |
| Routine procedures | 600–2,200¢ × head | `veterinary` | `engine/routine-husbandry.ts:195-254` |

Every handler sets `finance.cashCents = accountBalanceCents(ledger, 'cash')` after posting, so the next tick's cash/ledger invariant holds (CHANGELOG `Unreleased` entry confirms this fix — **committed-artifact**, not proof of today's behavior).

## Scheduler / Night caller

`postLedgerEntry` is synchronous in each handler; `advanceConsultationNight` (Night) does **not** post any fee (`consultation.ts:282-345`). Night finance (`engine/finance-system.ts:86-145`) settles other obligations in fixed order but adds no vet charge.

## Persisted state and invariants

`assertLedgerBalanced` (`ledger.ts:214`) is part of `assertStateInvariants` (`engine/state/invariants.ts:89`); postings carry sequential `POST-000nnn` ids (`ledger.ts:182`). `scoreFarmRun` (`engine/scoring.ts:813`) derives NAV from terminal cash/assets; expense accounts reduce NAV through cash.

## Observation / alert

The `postings` view (`observe.ts:1701`) and `cashFlow` expose posted entries and the payable wall; booking result returns `costCents`.

## Ledger / NAV settlement (detail)

`accountBalanceCents` for `cash` (asset) is `debits - credits` (`ledger.ts:208-210`); crediting cash for each fee lowers `finance.cashCents` and therefore NAV. `professional_fees` and `veterinary` are expense accounts whose debit balances feed P&L, not a separate NAV bucket — correct double-entry behavior.

## Exact source symbols

| Symbol | File:line |
|---|---|
| `CHART_OF_ACCOUNTS` (`veterinary`, `professional_fees`) | `src/farmbench/engine/ledger.ts:107`, `112` |
| `postLedgerEntry` / `accountBalanceCents` / `assertLedgerBalanced` | `src/farmbench/engine/ledger.ts:132-191`, `194-211`, `214-219` |
| Consult fee posting | `src/farmbench/engine/consultation.ts:246-262` |
| Procedure fee postings | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:634-642`, `763-771`, `860-868` |
| Euthanasia fee posting | `src/farmbench/tools/registry/animal-care.ts:1001-1016` |
| `scoreFarmRun` / `assertStateInvariants` | `src/farmbench/engine/scoring.ts:813` / `src/farmbench/engine/state/invariants.ts:89` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Executed | Balanced posting on each product | Pass | source-verified |
| Effective | Cash re-derived from ledger after posting | Pass | source-verified |
| Settled | No second charge at reply | Pass | source-verified |
| Settled | Ledger balanced; accounts exist | Pass | source-verified |
| Durable | Postings persist across tick/year | Pass | source-verified |
| Observable | Postings/cashFlow view | Pass | source-verified |

## Regression scenarios

- **Positive:** A consult followed two days later by `call_vet` yields exactly two postings: 25,000¢ to `professional_fees` and 8,000¢ to `veterinary`, with `assertLedgerBalanced` passing on the next tick.
- **Negative:** `advanceConsultationNight` on a due reply leaves `ledger.postings.length` unchanged; a 0% cash state returns `INSUFFICIENT_FUNDS` with no posting.

Runtime: **not re-probed**.
