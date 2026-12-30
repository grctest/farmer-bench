# Stage 3 — Fee debit

**Question:** does `requestConsultation` charge the documented fee as a real cash outlay?

## Contract

`lat.md/information-programs.md#Professional consultations`: "requestConsultation charges
the fee, grades the brief and sets a reply day with `info-state.ts#addInfoDays`". The six
fees are vet 25,000c / agronomist 15,000c / nutritionist 12,000c / accountant 20,000c /
lawyer 30,000c / union_rep 5,000c (`SPECIALISTS`).

## Live call chain (source-verified)

`requestConsultation` (`src/farmbench/engine/consultation.ts`) computes `feeCents` from
`SPECIALISTS[specialistId].costCents` × `reputationServiceFeeMultiplier` for vet and
nutritionist only, rejects `INSUFFICIENT_FUNDS` when `state.finance.cashCents < feeCents`,
posts a two-line ledger entry (`professional_fees` debit, `cash` credit) via
`postLedgerEntry`, and rewrites `finance.cashCents = accountBalanceCents(ledger, 'cash')`.
The booking also nudges vet/agronomist/nutritionist reputation (`adjustReputation`).

## Fixed-seed probe (`--seed 1`, morning day 1)

- Single vet booking: `manage_consultation action=request` →
  `OK {id:'CONSULT-0-1-0', costCents:25000, specialistId:'vet', arrivalDay:3}`;
  `cashBefore - cashAfter = 25000`.
- Booking all six on day 1:
  - total `professional_fees` balance movement `+107000` (= 25000+15000+12000+20000+30000+5000);
  - cash delta `107000`;
  - 6 new ledger postings; `assertLedgerBalanced` returns true.
  - Ledger tails: `professional_fees:debit:25000 / cash:credit:25000` ("Consultation:
    Veterinarian"), and the same pair for each specialist.
- Reputation-priced fee is real and bounded: after the first vet booking the next vet
  requests charged `24975`, `24950`, `24925`, `24900`, `24875` (vet standing 56 → price
  multiplier 0.999). `assertConsultationState` bounds vet/nutritionist `costCents` to ±10%
  of catalog (`invariants-extra.ts:1807-1820`).
- `INSUFFICIENT_FUNDS` is reachable by construction (guard before the ledger write); not
  separately probed in this run.

## Verdict

**Pass.** The fee is a real, balanced double-entry cash outlay with a persisted cost on the
`ConsultationRecord`, not a notice or advisory label.

### Minor note

The booking response returns `costCents` without `arrivalYearIndex` and without remaining
budget. Because requests are rejected when `arrival.yearIndex > clock.yearIndex`, a
year-end booking is refused with only `VALIDATION_ERROR` (see F5).
