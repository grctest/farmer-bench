# Input supplier verification

## Fixed evidence setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**.

## Verified (source-verified)

- `COUNTERPARTY.inputSupplier` exists and is pre-seeded (`src/farmbench/engine/reputation.ts:41`, `src/farmbench/engine/scenario.ts:806`).
- Per-id key and single writer (`src/farmbench/engine/reputation.ts:347`, `:371`).
- Availability and quote both consume persisted standing (`src/farmbench/engine/input-market.ts:176`, `:688`, `:797`).
- Settlement credits once per order via a persisted marker (`src/farmbench/engine/input-supplier-standing.ts:13`).
- Cancellation docks once (`src/farmbench/engine/input-market.ts:461`).
- Invariant and reload parity (`src/farmbench/engine/state/invariants-community.ts:196`, `src/farmbench/engine/state/invariants-standing-reload.ts:67`).

## Not verified

- Live dispatcher success of `order_input`/`cancel_input_order`.
- Whether the missing observation view materially changes an agent's season outcome.
- Seed-level profitability.

## Queries used

- `rg "inputSupplier|input_supplier|inputStanding" src/farmbench/engine/observe-views.ts`
- `rg "inputSupplier|input_supplier" src/farmbench/tools`
- `rg "PESTICIDE_STORAGE_CENTS_PER_L|STORAGE_EFFICACY_HALF_LIFE_DAYS" src/farmbench/engine/sprayer-hygiene.ts`
- direct reads of `input-market.ts`, `input-supplier-standing.ts`, `reputation.ts`, `buyer-standing.ts`.

## Evidence-class summary

- source-verified: all material claims.
- committed-artifact: none.
- runtime-probed: none.
- historical: none relied upon.

## Verdict

Partially functional (technical support), driven by INS-01. Economic result: not verifiable from source alone.
