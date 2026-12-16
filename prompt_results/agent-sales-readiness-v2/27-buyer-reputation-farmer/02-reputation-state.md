# Stage 2 — Reputation state

Question: check `COUNTERPARTY`; are scores real state that the agent can observe and change?

## What works

- **source-verified** `COUNTERPARTY` is a closed key table (`elevator`, `elevator-staff`,
  `processor`, `landlord`, `vet`, `agronomist`, `crop_consultant`, `nutritionist`, `contractor`,
  `beekeeper`, `workers`, `regulator`, `coop`, `coop_contract`, `input_supplier`) at
  `src/farmbench/engine/reputation.ts:16-52`.
- **source-verified** Scores persist in `state.reputation.counterparties` as
  `CounterpartyReputationState` (score, defaults, violations, last update, last reason) and default
  to 50 (`reputation.ts:60`, `:127-150`).
- **source-verified** Scores are bounded 0..100 (`REPUTATION_MIN_SCORE`/`MAX_SCORE`) and changed only
  through `adjustReputation`-family writers (`recordSaleReputation`, `recordDefaultReputation`,
  `recordViolationReputation`, `recordProcessorStanding`).
- **source-verified** `reputationBand` maps scores to trusted/good/neutral/watch/blacklisted
  (`reputation.ts:92-100`).

## What is missing for an agent

- **source-verified** `LENDER_REPUTATION_KEY` is deliberately not pre-seeded (`reputation.ts:66-70`),
  so a lender record appears only after a default; the observation cannot show a neutral lender
  entry the agent might expect.
- **source-verified** There is no tool that directly sets a score; the agent changes it only through
  economic actions (sales, defaults, violations), which is correct but slow to observe.
