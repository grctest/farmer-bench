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

## Enhancement pass

Re-verified from current source (no runtime probe, no lat CLI, no dispatcher probe):

- INS-01 **Corrected** (Medium -> Low) - the score/band is already in the observation tail: `src/farmbench/engine/observe-views.ts:3699-3708` builds the counterparty list and `src/farmbench/engine/observe.ts:3426` spreads it in; only a supplier-specific view with consequence and next tool is missing (`regulatorStandingView` call at `observe-views.ts:4121`).
- INS-02 **Confirmed** (Low) - `src/farmbench/engine/reputation.ts:371-401` writes both `input_supplier:<id>` and `input_supplier`.
- INS-03 **Confirmed** (Low) - `src/farmbench/engine/input-market.ts:176-183` takes a 0..1 fraction; callers at `:685-693` pass `supplierScore / 100`.
- NEW-01 **New** (High) - standing is credited at placement (`input-market.ts:976-994`; `input-supplier-standing.ts:33-39`) but cancellation refunds non-seed orders in full and docks only -1 (`input-market.ts:419-422,453-474`), a repeatable cash-neutral standing mint.

Could not re-verify: dispatcher success, season-level economic effect, second-cycle behaviour (not
re-probed).

Queries used in this pass: `grep` for `inputSupplier|input_supplier` across `src/farmbench`;
direct reads of `input-market.ts` (`:150-199`, `:380-509`, `:590-729`, `:940-1019`,
`:1538-1617`), `input-supplier-standing.ts`, `reputation.ts` (`:20-199`, `:330-509`),
`observe-views.ts` (`:3690-3719`, `:4120-4121`) and `observe.ts` (`:3390-3449`).

Evidence-class summary for the pass: source-verified for every disposition; committed-artifact,
runtime-probed and historical none. Counts: 2 confirmed / 1 corrected / 0 invalidated / 1 new.
