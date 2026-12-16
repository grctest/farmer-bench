# Stage 1 - Orientation

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` (368), `get_specialty_terms` (`:796`), contract signing (`:400-500`), `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (667).

## What works

An agent can read the programme terms before signing (`get_specialty_terms` returns `specialtyProgrammeTerms(programmeId)` including documents, premium, delivery day, obligations and traps), see its lots and persisted identity records, and read signed contracts with their status, programme, committed quantity, delivery slot and filed documents. The florist terms disclose the bunch unit, morning/afternoon slots, per-bunch premium and shortfall rate.

## What is broken

The terms readout does not publish the current market quote beside the programme premium, so the agent cannot see the expected settlement before delivering; it must call the pricing read separately.

## Fix

Include the graded market quote and the expected net in `get_specialty_terms`.
