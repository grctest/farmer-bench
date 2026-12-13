# Stage 3 - Fee debit

Verdict: **works**. The documented fee is a real cash outlay.

## What the stage promises

`requestConsultation` charges the documented fee as a real cash outlay.

## What the code does

- `src/farmbench/engine/consultation.ts#requestConsultation` (306-515):
  - reads the fee from `SPECIALISTS[id].costCents` (400, 408-411);
  - for the vet only, scales by persisted standing
    `reputationServiceFeeMultiplier(getReputationScore(state, COUNTERPARTY.vet))`
    (402-407);
  - refuses when cash is below the fee (`INSUFFICIENT_FUNDS`, 412-414);
  - posts `professional_fees` debit / `cash` credit and recomputes cash (452-475);
  - adjusts specialist reputation on booking (477-509).
- Caller: `manage_consultation action=request`
  (`src/farmbench/tools/registry/consultation.ts:158-196`), plus
  `consult_union_rep` and the alias.

## What works

- The fee is settled through the ledger, not displayed only; the response returns `costCents` (510-514).
- A covered specialist cannot be consulted for free: there is no waiver path.

## What is missing

- The status menu quotes the base fee (25,000 for the vet) while the charged fee can be higher or lower by the standing multiplier; `vetStanding` is listed but the effective price is not computed for the agent (PC-05, Low).

Runtime: **not re-probed**.
