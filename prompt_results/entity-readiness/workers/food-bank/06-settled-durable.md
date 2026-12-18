# Gate roll-up — Settled and durable

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, 365-day/4-phase horizon. Source-only; not re-probed. This is a roll-up of the 13 stage documents, not an additional stage.

## Result: Partial

| Check | Result | Evidence |
|---|---|---|
| No cash/receivable from product gift | Pass | product branch has no `postLedgerEntry`; `DonationRecord` has no receivable field |
| Cash gift posts balanced charity/cash once | Pass | `applyCashLedger` + `postLedgerEntry` with balanced legs |
| Inventory/NAV settle once | Pass | lot quantity/value reduced; `scoring.ts:771-779` values remaining lots |
| Standing gain persisted and NAV-neutralized | Pass | `donationStandingPoints`; `scoring.ts:629-653` |
| Receipts survive tick/year boundary | Pass | `resetFoodBankIntake` preserves history; Night caller each day |
| Invariants survive next tick/phase/year | Partial | FB-M3: >10,000 receipts trips `assertFoodBankIntake` after a legitimate sequence of gifts |
| Scoring includes donated lot correctly | Pass | removed value leaves NAV, no revenue leg |

## Trace summary

- Ledger: `engine/ledger.ts#postLedgerEntry` (150), `#accountBalanceCents`.
- NAV: `engine/scoring.ts#scoreFarmRun`/`#collectRawSums` (771–779), standing neutralization (629–653).
- Invariants: `invariants-community.ts#assertFoodBankIntake` (75–136); `invariants.ts#assertStateInvariants` (193); dispatcher 1620; tick 117.
- Evidence matrix: see [06-no-cash-only-standing.md](06-no-cash-only-standing.md), [12-economics-invariants-repeatability.md](12-economics-invariants-repeatability.md), [13-record-durability.md](13-record-durability.md).

## Findings

FB-M3 (Critical). Exact fix in [findings-and-fixes.md](findings-and-fixes.md).
