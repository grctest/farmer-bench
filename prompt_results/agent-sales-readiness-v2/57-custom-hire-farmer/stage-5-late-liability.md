# Stage 5 — Late liability

Question: `customWorkLateLiabilityCents` — does a late job debit cash or
standing?

## What works (`runtime-probed`, seed 1)

- `customWorkLateLiabilityCents` (`src/farmbench/engine/ancillary-income.ts:148`)
  prices `promised × (0.25 + 0.10 × min(daysLate, 10))`.
- Live callers: `tools/registry/finance.ts:3217` (`record_ancillary_income`) and
  `engine/custom-job-market.ts:711` (`accept_custom_job`).
- In `record_ancillary_income` the claim is posted through the canonical
  `postCustomWorkLateLiability` (`src/farmbench/engine/finance.ts:158`): `losses`
  debit, then `cash` credit for the payable part and `accounts_payable` credit
  for any remainder, **independent of the income cap** (`finance.ts:3315-3345`,
  `:3416-3421`).
- Probe `RECORD_LATE_JOB` (offer 6000×3, `daysLate: 3`,
  `clientId: 'neighbour:neighbour-hansen'`):
  - `liabilityCents: 9900` (18 000 × 0.55);
  - cash moved `-3900` net (6000 recorded income − 9900 liability);
  - ledger postings: `Record ancillary custom work` (cash debit 6000 /
    `custom_work` credit 6000) and `Custom work late liability`
    (`losses` debit 9900 / `cash` credit 9900);
  - contractor reputation 50 → 35 and `neighbour-hansen` standing 50 → 35.
- Late or failed work with an unknown neighbour is refused:
  `RECORD_LATE_UNKNOWN_NEIGHBOUR` → `UNKNOWN_NEIGHBOUR`, no cash or standing
  moved. This stops an agent naming a fictitious client to trigger a late
  settlement (the guard is in `finance.ts:3094-3113` and
  `custom-job-market.ts:551-561`).
- `accept_custom_job` derives lateness from the persisted offer deadline rather
  than trusting the caller (`custom-job-market.ts:538-546`), and the probe's
  day-1 `ACCEPT_CUSTOM_JOB_TILLAGE` returned `daysLate: 0` and
  `liabilityCents: 0`.

## What is broken or missing for an agent

1. **The two paths clip liability differently.** `accept_custom_job` computes
   `liabilityCents = Math.min(revenueCents, claim)` and folds a 25% failure
   charge into `claim` (`custom-job-market.ts:710-716`), so a job whose revenue
   was capped away (e.g. the phase cap already consumed) can owe **zero**
   late/failure liability. `record_ancillary_income` explicitly does the
   opposite ("never truncated by this call's income cap") and can drive cash
   negative. F57-07.
2. **Late liability on a posted offer uses the wrong offer row if the same
   `offerId` was re-posted** — the probe's 9900 was computed from the 6000×3
   row, not the first 5000×3 row (F57-05).
3. **No standing penalty without a real neighbour, but no positive credit
   either** (see Stage 6).
4. **No read tool publishes the liability claim before accepting.** The
   `quote_custom_job` preflight (`custom-job-market.ts:458`) returns rate,
   units, hours and buyer standing but not the late/expiry exposure, and the
   observation slice has no liability field.

## How to fix

- Make `accept_custom_job` settle the late/failure claim through
  `postCustomWorkLateLiability` (cash first, then `accounts_payable`) and drop
  the `Math.min(revenueCents, claim)` clip; keep the 25% failure charge only if
  it is published.
- Surface `lateLiabilityCents` in `quote_custom_job` for the offer deadline and
  in the `customHire` observation slice.
- Fix the duplicate-`offerId` resolution so liability always prices from the
  single canonical offer row.
